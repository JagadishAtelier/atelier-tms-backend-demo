import Task from "./task.models.js";
import Project from "../../project/models/project.models.js";
import Employee from "../../employee/models/employee.model.js";
import TaskDiscussion from "./taskdiscussion.models.js";

// ===== Associations =====
Task.belongsTo(Project, {
  foreignKey: "project_id",
  as: "project",
});

// Task.belongsTo(Employee, {
//   foreignKey: "assigned_to",
//   as: "assignee",
// });

Project.hasMany(Task, {
  foreignKey: "project_id",
  as: "tasks",
});

// Employee.hasMany(Task, {
//   foreignKey: "assigned_to",
//   as: "tasks",
// });

// Discussion Associations
Task.hasMany(TaskDiscussion, {
  foreignKey: "task_id",
  as: "discussions",
});

TaskDiscussion.belongsTo(Task, {
  foreignKey: "task_id",
  as: "task",
});

// TaskDiscussion.belongsTo(Employee, {
//   foreignKey: "user_id",
//   as: "user",
// });


export { Task, Project, Employee, TaskDiscussion };
