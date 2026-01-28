// src/controllers/attendance.controller.js
import attendanceService from "../service/attendance.service.js";
import parseZodSchema from "../../../utils/zodPharser.js";
import { createAttendanceSchema, updateAttendanceSchema } from "../dto/attendance.dto.js";

const attendanceController = {
  
  async create(req, res) {
    try {
      // validate input and normalize
      const employeeEmail = req.user?.email || null;

      const existingEmployee = await attendanceService.getEmployeeByEmail(employeeEmail);
      console.log("Existing Employee:", existingEmployee);

      const data = await parseZodSchema(createAttendanceSchema, req.body);

      // Attach audit info
      data.employee_id = existingEmployee.id || null;
      data.created_by = req.user?.id;
      data.created_by_name = req.user?.username;
      data.created_by_email = req.user?.email;

      // CALL SERVICE (service returns persisted/fresh row)
      const result = await attendanceService.create(data, req.user);

      // Send the persisted row back
      return res.sendSuccess(result, "Attendance recorded successfully");
    } catch (error) {
      // standard error response
      return res.sendError(error.message || "Failed to record attendance");
    }
  },

  async getAll(req, res) {
    try {
      const employeeEmail = req.user?.email || null;

      if (!employeeEmail) {
        return res.sendError("Employee ID not found in token");
      }
      
      
      const result = await attendanceService.getAll(req.query);
      return res.sendSuccess(result, "Attendances fetched successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to fetch attendances");
    }
  },

  async getById(req, res) {
    try {
      const { id } = req.params;
      const attendance = await attendanceService.getById(id);
      return res.sendSuccess(attendance, "Attendance fetched successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to fetch attendance");
    }
  },

  async update(req, res) {
    try {
      const { id } = req.params;
      const data = await parseZodSchema(updateAttendanceSchema, req.body);

      data.updated_by = req.user?.id;
      data.updated_by_name = req.user?.username;
      data.updated_by_email = req.user?.email;

      const updated = await attendanceService.update(id, data, req.user);
      return res.sendSuccess(updated, "Attendance updated successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to update attendance");
    }
  },

  async delete(req, res) {
    try {
      const { id } = req.params;
      const result = await attendanceService.delete(id, req.user);
      return res.sendSuccess(result, "Attendance deleted successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to delete attendance");
    }
  },

  async restore(req, res) {
    try {
      const { id } = req.params;
      const result = await attendanceService.restore(id, req.user);
      return res.sendSuccess(result, "Attendance restored successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to restore attendance");
    }
  },

  async getToday(req, res) {
    try {
      const employeeEmail = req.user?.email || null;

      if (!employeeEmail) {
        return res.sendError("Employee ID not found in token");
      }

      const attendance =
        await attendanceService.getTodayEmployeeAttendance(employeeEmail);

      if (!attendance) {
        return res.sendSuccess(null, "No attendance found for today");
      }

      return res.sendSuccess(
        attendance,
        "Today's attendance fetched successfully"
      );
    } catch (error) {
      console.error("❌ getToday controller error:", error.message);
      return res.sendError(
        error.message || "Failed to fetch today's attendance"
      );
    }
  },
};

export default attendanceController;
