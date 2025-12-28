import Task from "./task.models.js";
import Project from "../../project/models/project.models.js";
import Employee from "../../employee/models/employee.model.js";

// ===== Associations =====
Task.belongsTo(Project, {
  foreignKey: "project_id",
  as: "project",
});

Task.belongsTo(Employee, {
  foreignKey: "assigned_to",
  as: "assignee",
});

Project.hasMany(Task, {
  foreignKey: "project_id",
  as: "tasks",
});

Employee.hasMany(Task, {
  foreignKey: "assigned_to",
  as: "tasks",
});

export { Task, Project, Employee };
