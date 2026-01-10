import { Op, fn, col } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import Task from "../models/task.models.js";
import Project from "../../project/models/project.models.js";
import Employee from "../../employee/models/employee.model.js";
import Tasktiming from "../models/tasktiming.models.js";
import "../models/index.js";

// mailer (shared transporter)
import transporter, { VERIFIED_SENDER } from "../../../utils/mailer.js";

// push notification service
import pushNotificationService from "../../notification/service/pushNotification.service.js";

/**
 * Utility: Recalculate Project timetaken (keeps your existing function)
 */
async function updateProjectTimeTaken(project_id) {
  try {
    const result = await Task.findAll({
      where: {
        project_id,
        is_active: true,
        timetaken: { [Op.ne]: null },
      },
      attributes: [
        [fn("SEC_TO_TIME", fn("SUM", fn("TIME_TO_SEC", col("timetaken")))), "total_time"],
      ],
      raw: true,
    });

    const totalTime = result?.[0]?.total_time || null;

    await Project.update(
      { timetaken: totalTime },
      { where: { id: project_id } }
    );
  } catch (err) {
    console.error("❌ Failed to update project timetaken:", err.message);
    // do not throw to avoid breaking upstream flows that call this util
  }
}

/** Helpers for IST time and conversions */
function getCurrentISTTimeString() {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const ist = new Date(utc + 5.5 * 60 * 60000);
  // Return HH:MM:SS
  return ist.toTimeString().split(" ")[0];
}

function parseTimeStrToISTDate(timeStr) {
  // timeStr expected "HH:MM:SS"
  const [hh, mm, ss] = (timeStr || "00:00:00").split(":").map((n) => parseInt(n, 10) || 0);
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const istNow = new Date(utc + 5.5 * 60 * 60000);
  return new Date(istNow.getFullYear(), istNow.getMonth(), istNow.getDate(), hh, mm, ss);
}

function secondsToHHMMSS(totalSeconds) {
  totalSeconds = Math.round(totalSeconds);
  const hh = Math.floor(totalSeconds / 3600);
  const mm = Math.floor((totalSeconds % 3600) / 60);
  const ss = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(hh)}:${pad(mm)}:${pad(ss)}`;
}

function hoursFloatToHHMMSS(hoursFloat) {
  const totalSeconds = Math.round(hoursFloat * 3600);
  return secondsToHHMMSS(totalSeconds);
}

const taskService = {
  /**
   * Create Task
   * - Force status to "Not Started"
   */
  async create(data, user) {
    try {
      const required = ["title", "project_id", "assigned_to"];
      for (const f of required) {
        if (!data[f]) throw new Error(`${f} is required`);
      }

      const project = await Project.findByPk(data.project_id);
      if (!project) throw new Error("Invalid project");

      const employee = await Employee.findByPk(data.assigned_to);
      if (!employee) throw new Error("Invalid employee");

      const employeeEmail = employee.email;
      if (!employeeEmail) throw new Error("Employee email not found");

      // Force status to "Not Started" on create
      const payload = {
        id: uuidv4(),
        ...data,
        status: "Not Started",
        total_hours: 0,
        created_by: user?.id || null,
        created_by_name: user?.username || null,
        created_by_email: user?.email || null,
      };

      const task = await Task.create(payload);

      // 🔄 Update project timetaken
      await updateProjectTimeTaken(data.project_id);

      // --- Send assignment email (non-blocking) ---
      (async () => {
        try {
          const clientUrl = process.env.CLIENT_URL || "https://tms.ateliertechnologysolutions.com";
          const html = `
            <div style="font-family: Arial, Helvetica, sans-serif; max-width:600px;">
              <h3>New Task Assigned</h3>
              <p>Hi ${employee.name || ""},</p>
              <p>A new task has been assigned to you:</p>
              <ul>
                <li><strong>Title:</strong> ${task.title}</li>
                <li><strong>Project:</strong> ${project.name}</li>
                <li><strong>Priority:</strong> ${task.priority || "N/A"}</li>
                <li><strong>Due:</strong> ${task.due_date_and_time || "Not set"}</li>
              </ul>
              <p><a href="${clientUrl}/projects/${project.id}/tasks/${task.id}">Open Task</a></p>
              <p>Regards,<br/>${process.env.APP_NAME || "Team"}</p>
            </div>
          `;

          await transporter.sendMail({
            from: `"${process.env.APP_NAME || "App"}" <${VERIFIED_SENDER}>`,
            to: employeeEmail,
            subject: `New Task Assigned: ${task.title}`,
            html,
          });

          console.log(`📨 Task assignment email sent to ${employeeEmail}`);
        } catch (mailErr) {
          console.error("❌ Failed to send task assignment email:", mailErr?.message || mailErr);
        }
      })();
      // --- end send email ---

      // --- Send push notifications (non-blocking) ---
      (async () => {
        try {
          // Notify assigned employee
          await pushNotificationService.notifyTaskCreated(
            task,
            employee,
            user,
            project
          );

          // Notify super admins
          await pushNotificationService.notifySuperAdmins(
            task,
            project,
            "TASK_CREATED",
            {
              assigned_to: employee.name,
              created_by: user?.username || "System",
              priority: task.priority,
            }
          );

          console.log(`🔔 Push notifications sent for task creation: ${task.id}`);
        } catch (pushErr) {
          console.error("❌ Failed to send push notifications:", pushErr?.message || pushErr);
        }
      })();
      // --- end push notifications ---

      return task;
    } catch (err) {
      console.error("❌ Error creating task:", err.message);
      throw err;
    }
  },

  /**
   * Get all tasks
   */
  async getAll(options = {}) {
    const {
      page = 1,
      limit = 10,
      search = "",
      status,
      priority,
      project_id,
      assigned_to,
      is_active,
      sort_by = "createdAt",
      sort_order = "DESC",
    } = options;

    const where = {};

    if (typeof is_active !== "undefined") where.is_active = is_active;
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (project_id) where.project_id = project_id;
    if (assigned_to) where.assigned_to = assigned_to;

    if (search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }

    const offset = (page - 1) * limit;

    const { count, rows } = await Task.findAndCountAll({
      where,
      limit: Number(limit),
      offset,
      order: [[sort_by, sort_order]],
      include: [
        {
          model: Project,
          as: "project",
          attributes: ["id", "name", "status", "timetaken"],
        },
        {
          model: Employee,
          as: "assignee",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    return {
      total: count,
      currentPage: Number(page),
      totalPages: Math.ceil(count / limit),
      data: rows,
    };
  },

  /**
   * Get task by ID
   */
  async getById(id) {
    const task = await Task.findByPk(id, {
      include: [
        {
          model: Project,
          as: "project",
          attributes: ["id", "name", "status", "timetaken"],
        },
        {
          model: Employee,
          as: "assignee",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    if (!task) throw new Error("Task not found");
    return task;
  },

  /**
   * Update task
   * - If status changes to "In Progress" -> create a Tasktiming start record (IST)
   * - If status changes from "In Progress" -> close latest open Tasktiming (set end_time, compute duration_hours)
   * - After timing changes, recalc task.total_hours and task.timetaken (HH:MM:SS)
   */
  async update(id, data, user) {
    const task = await Task.findByPk(id);
    if (!task) throw new Error("Task not found");

    const oldProjectId = task.project_id;
    const oldAssignedTo = task.assigned_to;
    const oldStatus = task.status;

    if (data.project_id && data.project_id !== task.project_id) {
      const project = await Project.findByPk(data.project_id);
      if (!project) throw new Error("Invalid project");
    }

    if (data.assigned_to && data.assigned_to !== task.assigned_to) {
      const employee = await Employee.findByPk(data.assigned_to);
      if (!employee) throw new Error("Invalid employee");
    }

    // Update main task fields
    await task.update({
      ...data,
      updated_by: user?.id || null,
      updated_by_name: user?.username || null,
      updated_by_email: user?.email || null,
    });

    // Handle status transitions
    const newStatus = data.status ?? task.status;

    // 1) If status changed to "In Progress" (and previously wasn't in progress) -> create start timing
    if (newStatus === "In Progress" && oldStatus !== "In Progress") {
      try {
        // avoid creating duplicate open timing for this task
        const openTiming = await Tasktiming.findOne({
          where: { task_id: id, end_time: null, is_active: true },
        });

        if (!openTiming) {
          const start_time = getCurrentISTTimeString();
          await Tasktiming.create({
            id: uuidv4(),
            task_id: id,
            start_time,
            end_time: null,
            duration_hours: null,
            is_active: true,
          });
          console.log(`⏱️ Created tasktiming start for task ${id} at ${start_time} (IST)`);
        } else {
          console.log(`⚠️ Open timing already exists for task ${id}, skipping create`);
        }
      } catch (err) {
        console.error("❌ Failed to create tasktiming start:", err.message || err);
      }
    }

    // 2) If previously "In Progress" and now changed to something else -> close open timing
    if (oldStatus === "In Progress" && newStatus !== "In Progress") {
      try {
        const openTiming = await Tasktiming.findOne({
          where: { task_id: id, end_time: null, is_active: true },
          order: [["createdAt", "DESC"]],
        });

        if (openTiming) {
          const end_time = getCurrentISTTimeString();
          // compute duration in hours
          const startDate = parseTimeStrToISTDate(openTiming.start_time);
          const endDate = parseTimeStrToISTDate(end_time);

          let diffMs = endDate - startDate;
          // if negative (crossed midnight), add 24h
          if (diffMs < 0) diffMs += 24 * 3600 * 1000;

          const duration_hours = Math.round((diffMs / (1000 * 3600)) * 1000) / 1000; // 3dp

          await openTiming.update({
            end_time,
            duration_hours,
          });

          console.log(`⏱️ Closed tasktiming ${openTiming.id} for task ${id} - duration ${duration_hours}h`);
        } else {
          console.warn(`⚠️ No open timing found to close for task ${id}`);
        }
      } catch (err) {
        console.error("❌ Failed to close tasktiming:", err.message || err);
      }
    }

    // Recalculate task.total_hours from tasktimings
    try {
      const timings = await Tasktiming.findAll({
        where: { task_id: id, is_active: true },
        attributes: ["duration_hours"],
        raw: true,
      });

      const total = timings.reduce((sum, t) => sum + (Number(t.duration_hours) || 0), 0);

      // update task.total_hours and timetaken (HH:MM:SS)
      const timetakenStr = hoursFloatToHHMMSS(total);
      await task.update({
        total_hours: total,
        timetaken: timetakenStr,
      });

      // If project changed or oldProject needs update, recalc project timetaken
      await updateProjectTimeTaken(oldProjectId);
      if (data.project_id && data.project_id !== oldProjectId) {
        await updateProjectTimeTaken(data.project_id);
      }
    } catch (err) {
      console.error("❌ Failed to recalc task total_hours:", err.message || err);
    }

    // If assignee changed, send notification to the new assignee
    if (data.assigned_to && data.assigned_to !== oldAssignedTo) {
      (async () => {
        try {
          const newEmployee = await Employee.findByPk(data.assigned_to);
          const project = await Project.findByPk(task.project_id);
          const clientUrl = process.env.CLIENT_URL || "https://your-client-url.example.com";

          if (!newEmployee?.email) {
            console.warn("No email for new assignee");
            return;
          }

          const html = `
            <div style="font-family: Arial, Helvetica, sans-serif; max-width:600px;">
              <h3>Task Re-assigned to You</h3>
              <p>Hi ${newEmployee.name || ""},</p>
              <p>The following task has been assigned to you:</p>
              <ul>
                <li><strong>Title:</strong> ${task.title}</li>
                <li><strong>Project:</strong> ${project?.name || "N/A"}</li>
              </ul>
              <p><a href="${clientUrl}/projects/${project?.id}/tasks/${task.id}">Open Task</a></p>
              <p>Regards,<br/>${process.env.APP_NAME || "Team"}</p>
            </div>
          `;

          await transporter.sendMail({
            from: `"${process.env.APP_NAME || "App"}" <${VERIFIED_SENDER}>`,
            to: newEmployee.email,
            subject: `Task Assigned: ${task.title}`,
            html,
          });

          console.log(`📨 Reassignment email sent to ${newEmployee.email}`);
        } catch (mailErr) {
          console.error("❌ Failed to send reassignment email:", mailErr?.message || mailErr);
        }
      })();
    }

    // --- Send push notifications for status change ---
    if (data.status && data.status !== oldStatus) {
      (async () => {
        try {
          const assignee = await Employee.findByPk(task.assigned_to);
          const project = await Project.findByPk(task.project_id);

          if (assignee && project) {
            // Notify the assignee about status change
            await pushNotificationService.notifyTaskStatusUpdated(
              task,
              assignee,
              user,
              project,
              oldStatus,
              data.status
            );

            // Notify super admins about status change
            await pushNotificationService.notifySuperAdmins(
              task,
              project,
              "TASK_STATUS_UPDATED",
              {
                old_status: oldStatus,
                new_status: data.status,
                updated_by: user?.username || "System",
                assignee: assignee.name,
              }
            );

            console.log(`🔔 Push notifications sent for status update: ${task.id}`);
          }
        } catch (pushErr) {
          console.error("❌ Failed to send status update push notifications:", pushErr?.message || pushErr);
        }
      })();
    }

    // --- Send push notifications for reassignment ---
    if (data.assigned_to && data.assigned_to !== oldAssignedTo) {
      (async () => {
        try {
          const newEmployee = await Employee.findByPk(data.assigned_to);
          const project = await Project.findByPk(task.project_id);

          if (newEmployee && project) {
            // Notify new assignee
            await pushNotificationService.notifyTaskCreated(
              task,
              newEmployee,
              user,
              project
            );

            console.log(`🔔 Push notification sent for task reassignment: ${task.id}`);
          }
        } catch (pushErr) {
          console.error("❌ Failed to send reassignment push notification:", pushErr?.message || pushErr);
        }
      })();
    }

    return task;
  },

  /**
   * Delete task
   */
  async delete(id, user, hardDelete = false) {
    const task = await Task.findByPk(id);
    if (!task) throw new Error("Task not found");

    const projectId = task.project_id;

    if (hardDelete) {
      await task.destroy();
    } else {
      await task.update({
        is_active: false,
        deleted_by: user?.id || null,
        deleted_by_name: user?.username || null,
        deleted_by_email: user?.email || null,
      });
    }

    // 🔄 Update project timetaken
    await updateProjectTimeTaken(projectId);

    return {
      message: hardDelete
        ? "Task permanently deleted"
        : "Task deactivated successfully",
    };
  },

  /**
   * Restore task
   */
  async restore(id, user) {
    const task = await Task.findByPk(id);
    if (!task) throw new Error("Task not found");

    await task.update({
      is_active: true,
      updated_by: user?.id || null,
      updated_by_name: user?.username || null,
      updated_by_email: user?.email || null,
    });

    // 🔄 Update project timetaken
    await updateProjectTimeTaken(task.project_id);

    return { message: "Task restored successfully" };
  },

  /**
   * Get tasks by project
   */
  async getByProject(project_id) {
    return Task.findAll({
      where: { project_id },
      order: [["createdAt", "DESC"]],
    });
  },

  /**
   * Get tasks by employee (by employee email)
   */
  async getByEmployee(employee_email) {
    const employee = await Employee.findOne({
      where: { email: employee_email },
    });
    if (!employee) throw new Error("Invalid employee");
    const employee_id = employee.id;
    return Task.findAll({
      where: { assigned_to: employee_id },
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: Project,
          as: "project",
          attributes: ["id", "name", "status", "timetaken"],
        },
        {
          model: Employee,
          as: "assignee",
          attributes: ["id", "name", "email"],
        },
      ],
    });
  },
};

export default taskService;
