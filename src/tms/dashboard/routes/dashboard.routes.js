import express from "express";
import dashboardController from "../controller/dashboard.controller.js";
import { verifyToken } from "../../../middleware/auth.js";

const router = express.Router();

// Apply authentication to all dashboard routes
router.use(verifyToken());

// Dashboard routes
router.get("/admin", dashboardController.getAdminDashboard);
router.get("/employee", dashboardController.getEmployeeDashboard);
router.get("/employee/:employeeId", dashboardController.getEmployeeDashboard);

export default router;
