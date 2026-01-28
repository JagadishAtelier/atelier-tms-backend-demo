// src/modules/project/controller/project.controller.js
import projectService from "../service/project.service.js";
import parseZodSchema from "../../../utils/zodPharser.js";
import {
  createProjectSchema,
  updateProjectSchema,
} from "../dto/project.dto.js";

const projectController = {
  /**
   * ✅ Create Project
   */
  async create(req, res) {
    try {
      const projectData = await parseZodSchema(
        createProjectSchema,
        req.body
      );

      // Handle attachment (Create)
      if (req.file) {
        projectData.attachments = [{
          name: req.file.originalname,
          url: req.file.location,
          type: req.file.mimetype,
          key: req.file.key
        }];
      }

      // Add audit info
      projectData.created_by = req.user?.id;
      projectData.created_by_name = req.user?.username;
      projectData.created_by_email = req.user?.email;

      const project = await projectService.create(projectData, req.user);
      return res.sendSuccess(project, "Project created successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to create project");
    }
  },

  /**
   * ✅ Get All Projects (filters & pagination)
   */
  async getAll(req, res) {
    try {
      const projects = await projectService.getAll(req.query);
      return res.sendSuccess(projects, "Projects fetched successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to fetch projects");
    }
  },

  /**
   * ✅ Get Project by ID
   */
  async getById(req, res) {
    try {
      const { id } = req.params;
      const project = await projectService.getById(id);
      return res.sendSuccess(project, "Project fetched successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to fetch project");
    }
  },

  /**
   * ✅ Update Project
   */
  async update(req, res) {
    try {
      const { id } = req.params;
      const data = await parseZodSchema(updateProjectSchema, req.body);

      // Handle attachment (Update - Append)
      if (req.file) {
        // We need existing project to append (or we can just push if we want)
        // Ideally we should let service handle this, but here we can prepare the data
        const existingProject = await projectService.getById(id);
        const existingAttachments = existingProject.attachments || [];

        data.attachments = [
          ...existingAttachments,
          {
            name: req.file.originalname,
            url: req.file.location,
            type: req.file.mimetype,
            key: req.file.key
          }
        ];
      }

      data.updated_by = req.user?.id;
      data.updated_by_name = req.user?.username;
      data.updated_by_email = req.user?.email;

      const updatedProject = await projectService.update(id, data, req.user);
      return res.sendSuccess(updatedProject, "Project updated successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to update project");
    }
  },

  /**
   * ✅ Soft Delete Project
   */
  async delete(req, res) {
    try {
      const { id } = req.params;
      const result = await projectService.delete(id, req.user);
      return res.sendSuccess(result, "Project deleted successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to delete project");
    }
  },

  /**
   * ✅ Restore Deleted Project
   */
  async restore(req, res) {
    try {
      const { id } = req.params;
      const result = await projectService.restore(id, req.user);
      return res.sendSuccess(result, "Project restored successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to restore project");
    }
  },

  /**
   * ✅ Project Time Report (date-wise & employee-wise)
   *
   * Route example: GET /projects/:id/time-report?from=2025-01-01&to=2025-01-31
   *
   * Query params:
   *  - from (optional) : YYYY-MM-DD or any Date parseable string
   *  - to   (optional) : YYYY-MM-DD or any Date parseable string
   */
  async timeReport(req, res) {
    try {
      const { id } = req.params;
      const { from, to } = req.query;

      // Basic validation for dates (if provided)
      if (from && isNaN(Date.parse(from))) {
        throw new Error("Invalid 'from' date format. Use YYYY-MM-DD.");
      }
      if (to && isNaN(Date.parse(to))) {
        throw new Error("Invalid 'to' date format. Use YYYY-MM-DD.");
      }

      const report = await projectService.getProjectTimeReport({
        projectId: id,
        from,
        to,
      });

      return res.sendSuccess(report, "Project time report fetched successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to fetch project time report");
    }
  },
};

export default projectController;
