// src/services/task.service.js
import { Op, fn, col } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import Task from "../models/task.models.js";
import Project from "../../project/models/project.models.js";
import Employee from "../../employee/models/employee.model.js";
import "../models/index.js"

/**
 * Utility: Recalculate Project timetaken
 */
async function updateProjectTimeTaken(project_id) {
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
}

const taskService = {
  /**
   * Create Task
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

      const task = await Task.create({
        id: uuidv4(),
        ...data,
        created_by: user?.id || null,
        created_by_name: user?.username || null,
        created_by_email: user?.email || null,
      });

      // 🔄 Update project timetaken
      await updateProjectTimeTaken(data.project_id);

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
   */
  async update(id, data, user) {
    const task = await Task.findByPk(id);
    if (!task) throw new Error("Task not found");

    const oldProjectId = task.project_id;

    if (data.project_id && data.project_id !== task.project_id) {
      const project = await Project.findByPk(data.project_id);
      if (!project) throw new Error("Invalid project");
    }

    if (data.assigned_to && data.assigned_to !== task.assigned_to) {
      const employee = await Employee.findByPk(data.assigned_to);
      if (!employee) throw new Error("Invalid employee");
    }

    await task.update({
      ...data,
      updated_by: user?.id || null,
      updated_by_name: user?.username || null,
      updated_by_email: user?.email || null,
    });

    // 🔄 Update timetaken for old & new project
    await updateProjectTimeTaken(oldProjectId);
    if (data.project_id && data.project_id !== oldProjectId) {
      await updateProjectTimeTaken(data.project_id);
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
   * Get tasks by employee
   */
  async getByEmployee(employee_email) {
    const employee = await Employee.findOne({
      where: { email: employee_email },
    })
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
