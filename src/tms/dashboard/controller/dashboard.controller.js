import dashboardService from "../service/dashboard.service.js";

const dashboardController = {
  /**
   * Get Admin Dashboard
   */
  async getAdminDashboard(req, res) {
    try {
      const dashboard = await dashboardService.getAdminDashboard();
      return res.sendSuccess(dashboard, "Admin dashboard retrieved successfully");
    } catch (error) {
      console.error("Error in getAdminDashboard:", error);
      return res.sendError(error.message || "Failed to fetch admin dashboard");
    }
  },

  /**
   * Get Employee Dashboard
   */
  async getEmployeeDashboard(req, res) {
    try {
      const employeeId = req.user?.employee_id || req.params.employeeId;
      
      if (!employeeId) {
        return res.sendError("Employee ID not found");
      }

      const dashboard = await dashboardService.getEmployeeDashboard(employeeId);
      return res.sendSuccess(dashboard, "Employee dashboard retrieved successfully");
    } catch (error) {
      console.error("Error in getEmployeeDashboard:", error);
      return res.sendError(error.message || "Failed to fetch employee dashboard");
    }
  },
};

export default dashboardController;
