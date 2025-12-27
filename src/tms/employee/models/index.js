import attendance from "./attendance.model.js";
import employee from "./employee.model.js";

employee.hasMany(attendance, {
  foreignKey: "employee_id",
  as: "attendances",
});
attendance.belongsTo(employee, {
  foreignKey: "employee_id",
  as: "employee",
});