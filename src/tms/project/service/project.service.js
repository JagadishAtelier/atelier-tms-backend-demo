import { Op } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import Project from "../models/project.models.js";
import Employee from "../../employee/models/employee.model.js";
import Task from "../../task/models/task.models.js";

const projectService = {
  /**
   * Create Project
   */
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

  /**
   * Restore project
   */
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
};

export default projectService;
