import express from "express";
import employeeRoutes from "./employee/routes/index.js";
import projectRoutes from "./project/routes/index.js";
import taskRoutes from "./task/routes/index.js";
import notificationRoutes from "./notification/routes/notification.routes.js";
import dashboardRoutes from "./dashboard/routes/dashboard.routes.js";
import companyRoutes from "./Company/Routes/company.routes.js";

const router = express.Router();

router.use("/tms", employeeRoutes);
router.use("/tms", projectRoutes);
router.use("/tms", taskRoutes);
router.use("/tms/notifications", notificationRoutes);
router.use("/tms/dashboard", dashboardRoutes);
router.use("/tms", companyRoutes);

export default router;