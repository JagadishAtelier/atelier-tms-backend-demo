// src/modules/project/routes/project.routes.js
import express from "express";
import projectController from "../controller/project.controller.js";
import { verifyToken } from "../../../middleware/auth.js";
import { validate } from "../../../middleware/validate.js";
import {
  createProjectSchema,
  updateProjectSchema,
} from "../dto/project.dto.js";

import { uploadDocument } from "../../../middleware/uploadDocument.js";

const router = express.Router();

/**
 * ✅ Create Project
 * Access: Admin, Super Admin
 */
router.post(
  "/project",
  verifyToken(["Admin", "Super Admin"]),
  ...uploadDocument("document"),
  validate(createProjectSchema),
  projectController.create
);

/**
 * ✅ Get All Projects (filters, pagination)
 * Access: All authenticated users
 */
router.get(
  "/project",
  verifyToken(),
  projectController.getAll
);

/**
 * ✅ Get Project by ID
 * Access: All authenticated users
 */
router.get(
  "/project/:id",
  verifyToken(),
  projectController.getById
);

/**
 * ✅ Update Project
 * Access: Admin, Super Admin
 */
router.put(
  "/project/:id",
  verifyToken(["Admin", "Super Admin"]),
  ...uploadDocument("document"),
  validate(updateProjectSchema),
  projectController.update
);

/**
 * ✅ Soft Delete Project
 * Access: Admin, Super Admin
 */
router.delete(
  "/project/:id",
  verifyToken(["Admin", "Super Admin"]),
  projectController.delete
);

/**
 * ✅ Restore Deleted Project
 * Access: Admin, Super Admin
 */
router.patch(
  "/project/:id/restore",
  verifyToken(["Admin", "Super Admin"]),
  projectController.restore
);

export default router;
