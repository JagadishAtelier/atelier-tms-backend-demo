import express from "express";
import employeeRoutes from "./employee/routes/index.js";

const router = express.Router();

router.use("/tms", employeeRoutes);

export default router;