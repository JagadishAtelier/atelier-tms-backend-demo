import taskService from "../service/task.service.js";
import parseZodSchema from "../../../utils/zodPharser.js";
import {
  createTaskSchema,
  updateTaskSchema,
} from "../dto/task.dto.js";

const taskController = {
  /**
   * ✅ Create Task
   * - Validate body
   * - Attach audit info
   * - Return the fully populated task (project + assignee)
   */
  async create(req, res) {
    try {
      const taskData = await parseZodSchema(createTaskSchema, req.body);

      // Handle attachment (Create)
      if (req.file) {
        taskData.attachments = [{
          name: req.file.originalname,
          url: req.file.location,
          type: req.file.mimetype,
          key: req.file.key
        }];
      }

      // Audit info
      taskData.created_by = req.user?.id;
      taskData.created_by_name = req.user?.username;
      taskData.created_by_email = req.user?.email;

      const task = await taskService.create(taskData, req.user);

      // Fetch full task (with includes) so frontend has fresh state (total_hours, timetaken, assignee, project)
      const fullTask = await taskService.getById(task.id);

      return res.sendSuccess(fullTask, "Task created successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to create task");
    }
  },

  /**
   * ✅ Get All Tasks (pagination, filters, search)
   */
  async getAll(req, res) {
    try {
      const tasks = await taskService.getAll(req.query);
      return res.sendSuccess(tasks, "Tasks fetched successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to fetch tasks");
    }
  },

  /**
   * ✅ Get Task by ID
   */
  async getById(req, res) {
    try {
      const { id } = req.params;
      const task = await taskService.getById(id);
      return res.sendSuccess(task, "Task fetched successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to fetch task");
    }
  },

  /**
   * ✅ Update Task
   * - Validate body
   * - Attach audit info
   * - Return the fully populated, up-to-date task so the client sees updated timings/total_hours
   */
  async update(req, res) {
    try {
      const { id } = req.params;
      const data = await parseZodSchema(updateTaskSchema, req.body);

      // Handle attachment (Update - Append)
      if (req.file) {
        const existingTask = await taskService.getById(id);
        const existingAttachments = existingTask.attachments || [];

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

      await taskService.update(id, data, req.user);

      // Return full task after update (includes recalculated totals and relations)
      const updatedTask = await taskService.getById(id);
      return res.sendSuccess(updatedTask, "Task updated successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to update task");
    }
  },

  /**
   * ✅ Soft Delete Task
   */
  async delete(req, res) {
    try {
      const { id } = req.params;
      const result = await taskService.delete(id, req.user);
      return res.sendSuccess(result, "Task deleted successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to delete task");
    }
  },

  /**
   * ✅ Restore Deleted Task
   */
  async restore(req, res) {
    try {
      const { id } = req.params;
      const result = await taskService.restore(id, req.user);
      return res.sendSuccess(result, "Task restored successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to restore task");
    }
  },

  /**
   * ✅ Get Tasks by Project
   */
  async getByProject(req, res) {
    try {
      const { project_id } = req.params;
      const tasks = await taskService.getByProject(project_id);
      return res.sendSuccess(tasks, "Project tasks fetched successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to fetch project tasks");
    }
  },

  /**
   * ✅ Get Tasks by Employee
   */
  async getByEmployee(req, res) {
    try {
      const employee_email = req.user?.email;
      const tasks = await taskService.getByEmployee(employee_email);
      return res.sendSuccess(tasks, "Employee tasks fetched successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to fetch employee tasks");
    }
  },
};

export default taskController;

