import express from "express";
import employeeRoutes from "./employee/routes/index.js";
import projectRoutes from "./project/routes/index.js";
import taskRoutes from "./task/routes/index.js";

const router = express.Router();

router.use("/tms", employeeRoutes);
router.use("/tms", projectRoutes);
router.use("/tms", taskRoutes);

export default router;