import { Op } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import Project from "../models/project.models.js";
import Employee from "../../employee/models/employee.model.js";
<<<<<<< HEAD
import Task from "../../task/models/task.models.js";
=======
import { sequelize } from "../../../db/index.js";
>>>>>>> f66f149eb56447e01915a22bf702f3c054ab4f70

const projectService = {
  async create(data, user) {
    // ... (unchanged)
    try {
      const required = ["name", "project_lead"];
      for (const f of required) {
        if (!data[f]) throw new Error(`${f} is required`);
      }

      // Validate project lead
      const lead = await Employee.findByPk(data.project_lead);
      if (!lead) throw new Error("Invalid project lead");

      const project = await Project.create({
        id: uuidv4(),
        ...data,
        created_by: user?.id || null,
        created_by_name: user?.username || null,
        created_by_email: user?.email || null,
      });

      return project;
    } catch (err) {
      console.error("❌ Error creating project:", err.message);
      throw err;
    }
  },

  /**
   * Get all projects with pagination, search & filters
   */
  async getAll(options = {}) {
    const {
      page = 1,
      limit = 10,
      search = "",
      status,
      is_active,
      sort_by = "createdAt",
      sort_order = "DESC",
    } = options;

    const where = {};

    if (typeof is_active !== "undefined") where.is_active = is_active;
    if (status) where.status = status;

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }

    const offset = (page - 1) * limit;

    const { count, rows } = await Project.findAndCountAll({
      where,
      limit: Number(limit),
      offset,
      order: [[sort_by, sort_order]],
      distinct: true, // Important for correct count with includes
      include: [
        {
          model: Employee,
          as: "lead",
          attributes: ["id", "name", "email"],
        },
        {
          model: Task,
          as: "tasks",
          attributes: ["id", "status"], // Optimize payload
        }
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
   * Get project by ID
   */
  async getById(id) {
    const project = await Project.findByPk(id, {
      include: [
        {
          model: Employee,
          as: "lead",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    if (!project) throw new Error("Project not found");
    return project;
  },

  /**
   * Update project
   */
  async update(id, data, user) {
    const project = await Project.findByPk(id);
    if (!project) throw new Error("Project not found");

    // Validate project lead if changed
    if (data.project_lead && data.project_lead !== project.project_lead) {
      const lead = await Employee.findByPk(data.project_lead);
      if (!lead) throw new Error("Invalid project lead");
    }

    await project.update({
      ...data,
      updated_by: user?.id || null,
      updated_by_name: user?.username || null,
      updated_by_email: user?.email || null,
    });

    return project;
  },

  /**
   * Soft delete / Hard delete project
   */
  async delete(id, user, hardDelete = false) {
    const project = await Project.findByPk(id);
    if (!project) throw new Error("Project not found");

    if (hardDelete) {
      await project.destroy();
      return { message: "Project permanently deleted" };
    }

    await project.update({
      is_active: false,
      deleted_by: user?.id || null,
      deleted_by_name: user?.username || null,
      deleted_by_email: user?.email || null,
    });

    return { message: "Project deactivated successfully" };
  },

  async restore(id, user) {
    const project = await Project.findByPk(id);
    if (!project) throw new Error("Project not found");

    await project.update({
      is_active: true,
      updated_by: user?.id || null,
      updated_by_name: user?.username || null,
      updated_by_email: user?.email || null,
    });

    return { message: "Project restored successfully" };
  },

  /**
   * NEW:
   * Get project time report based on tasktimings and task totals.
   *
   * options: {
   *   projectId: <uuid> (required),
   *   from: <YYYY-MM-DD or Date string> (optional),
   *   to: <YYYY-MM-DD or Date string> (optional),
   *   // pagination not strictly necessary for reports but could be added
   * }
   *
   * Returns:
   * {
   *   project: <Project row>,
   *   perDateEmployee: [ { employee_id, employee_name, work_date, total_hours } ... ],
   *   perEmployeeTaskTotals: [ { employee_id, employee_name, task_total_hours } ... ],
   *   projectTotals: { total_from_timings, total_from_task_hours, grand_total }
   * }
   */
  async getProjectTimeReport(options = {}) {
    const { projectId, from, to } = options;
    if (!projectId) throw new Error("projectId is required");

    // validate project exists
    const project = await Project.findByPk(projectId);
    if (!project) throw new Error("Project not found");

    // Prepare date range; default wide range if not provided
    // We set fromDateTime at 00:00:00 and toDateTime at 23:59:59 to be inclusive
    const fromDateObj = from ? new Date(from) : new Date("1970-01-01T00:00:00Z");
    const toDateObj = to ? new Date(to) : new Date("3000-01-01T23:59:59Z");

    // Normalize to start/end of days (local timezone handling depends on runtime)
    const fromDateTime = new Date(
      Date.UTC(
        fromDateObj.getFullYear(),
        fromDateObj.getMonth(),
        fromDateObj.getDate(),
        0,
        0,
        0
      )
    ).toISOString(); // use ISO for replacements

    const toDateTime = new Date(
      Date.UTC(
        toDateObj.getFullYear(),
        toDateObj.getMonth(),
        toDateObj.getDate(),
        23,
        59,
        59
      )
    ).toISOString();

    try {
      // 1) Aggregate tasktimings by employee and date (use createdAt date for the work date)
      //    NOTE: using DATE(tt."createdAt") should work on MySQL and Postgres. If your dialect differs, adapt.
      const perDateEmployeeSql = `
        SELECT
          t.assigned_to AS employee_id,
          COALESCE(e.name, '') AS employee_name,
          DATE(tt.createdAt) AS work_date,
          COALESCE(SUM(tt.duration_hours), 0) AS total_hours
        FROM tasktimings tt
        JOIN task t ON tt.task_id = t.id
        LEFT JOIN employees e ON t.assigned_to = e.id
        WHERE t.project_id = :projectId
          AND tt.createdAt BETWEEN :fromDateTime AND :toDateTime
          AND tt.is_active = true
        GROUP BY t.assigned_to, e.name, DATE(tt.createdAt)
        ORDER BY DATE(tt.createdAt) ASC, e.name ASC
      `;

      const perDateEmployee = await sequelize.query(perDateEmployeeSql, {
        type: sequelize.QueryTypes.SELECT,
        replacements: { projectId, fromDateTime, toDateTime },
      });

      // 2) Aggregate task.total_hours by employee in the same date window using task.start_date if available
      //    If you want different logic (e.g., distribute across days) you can change this later.
      const perEmployeeTaskTotalsSql = `
        SELECT
          t.assigned_to AS employee_id,
          COALESCE(e.name, '') AS employee_name,
          COALESCE(SUM(t.total_hours), 0) AS task_total_hours
        FROM task t
        LEFT JOIN employees e ON t.assigned_to = e.id
        WHERE t.project_id = :projectId
          AND (
            (t.start_date IS NOT NULL AND DATE(t.start_date) BETWEEN DATE(:fromDateTime) AND DATE(:toDateTime))
            OR (t.start_date IS NULL)
          )
        GROUP BY t.assigned_to, e.name
        ORDER BY e.name ASC
      `;

      const perEmployeeTaskTotals = await sequelize.query(
        perEmployeeTaskTotalsSql,
        {
          type: sequelize.QueryTypes.SELECT,
          replacements: { projectId, fromDateTime, toDateTime },
        }
      );

      // 3) Project-level totals
      const totalFromTimings = perDateEmployee.reduce(
        (sum, r) => sum + Number(r.total_hours || 0),
        0
      );
      const totalFromTaskHours = perEmployeeTaskTotals.reduce(
        (sum, r) => sum + Number(r.task_total_hours || 0),
        0
      );

      const projectTotals = {
        total_from_timings: Number(totalFromTimings.toFixed(2)),
        total_from_task_hours: Number(totalFromTaskHours.toFixed(2)),
        grand_total: Number((totalFromTimings + totalFromTaskHours).toFixed(2)),
      };

      return {
        project,
        perDateEmployee,
        perEmployeeTaskTotals,
        projectTotals,
      };
    } catch (err) {
      console.error("❌ Error generating project time report:", err);
      throw err;
    }
  },
};

export default projectService;
