// src/modules/task/routes/task.routes.js
import express from "express";
import taskController from "../controller/task.controller.js";
import { verifyToken } from "../../../middleware/auth.js";
import { validate } from "../../../middleware/validate.js";
import {
  createTaskSchema,
  updateTaskSchema,
} from "../dto/task.dto.js";

import { uploadDocument } from "../../../middleware/uploadDocument.js";

const router = express.Router();

/**
 * ✅ Create Task
 * Access: Admin, Super Admin, Project Lead
 */
router.post(
  "/task",
  verifyToken(["Admin", "Super Admin", "Project Lead"]),
  ...uploadDocument("document"),
  validate(createTaskSchema),
  taskController.create
);

/**
 * ✅ Get All Tasks (filters, pagination)
 * Access: All authenticated users
 */
router.get(
  "/task",
  verifyToken(),
  taskController.getAll
);

/**
 * ✅ Get Task by ID
 * Access: All authenticated users
 */
router.get(
  "/task/:id",
  verifyToken(),
  taskController.getById
);

/**
 * ✅ Update Task
 * Access: Admin, Super Admin, Project Lead
 */
router.put(
  "/task/:id",
  verifyToken(["Admin", "Super Admin", "employee"]),
  ...uploadDocument("document"),
  validate(updateTaskSchema),
  taskController.update
);

/**
 * ✅ Soft Delete Task
 * Access: Admin, Super Admin
 */
router.delete(
  "/task/:id",
  verifyToken(["Admin", "Super Admin"]),
  taskController.delete
);

/**
 * ✅ Restore Deleted Task
 * Access: Admin, Super Admin
 */
router.patch(
  "/task/:id/restore",
  verifyToken(["Admin", "Super Admin"]),
  taskController.restore
);

/**
 * ✅ Get Tasks by Project
 * Access: All authenticated users
 */
router.get(
  "/task/project/:project_id",
  verifyToken(),
  taskController.getByProject
);


router.get(
  "/task/employee/me",
  verifyToken(["employee"]),
  taskController.getByEmployee
);

export default router;
