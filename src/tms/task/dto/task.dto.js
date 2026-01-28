import { z } from "zod";

// ===============================
// Enum Definitions
// ===============================
const taskStatusEnum = z.enum(
  ["Not Started", "In Progress", "Completed", "On Hold", "Cancelled"],
  { required_error: "Task status is required" }
);

const taskPriorityEnum = z.enum(
  ["Low", "Medium", "High"],
  { required_error: "Task priority is required" }
);

// Helper for HH:MM:SS regex message reuse
const timeHHMMSS = z
  .string()
  .regex(/^([0-1]\d|2[0-3]):([0-5]\d):([0-5]\d)$/, {
    message: "Time must be in HH:mm:ss format",
  });

// ===============================
// ✅ Create Task Schema
// - default status: "Not Started"
// - default total_hours: 0
// ===============================
export const createTaskSchema = z.object({
  title: z
    .string({ required_error: "Task title is required" })
    .min(3, "Task title must be at least 3 characters")
    .max(100, "Task title cannot exceed 100 characters"),

  description: z.string().optional(),
  notes: z.string().optional(),

  due_date_and_time: z
    .preprocess((val) => (val ? new Date(val) : undefined), z.date().optional())
    .optional(),

  start_date: z
    .preprocess((val) => (val ? new Date(val) : undefined), z.date().optional())
    .optional(),

  end_date: z
    .preprocess((val) => (val ? new Date(val) : undefined), z.date().optional())
    .optional(),

  // default to "Not Started" on creation
  status: taskStatusEnum.optional().default("Not Started"),

  priority: taskPriorityEnum.optional(),

  // Keep timetaken as HH:mm:ss if provided (optional)
  timetaken: timeHHMMSS.optional(),

  // total_hours stored as decimal hours (e.g. 1.5 = 1 hour 30 minutes)
  total_hours: z.coerce
    .number({ invalid_type_error: "total_hours must be a number" })
    .nonnegative()
    .optional()
    .default(0),

  project_id: z
    .string({ required_error: "Project ID is required" })
    .uuid("Invalid project ID"),

  assigned_to: z
    .preprocess((val) => {
      if (typeof val === "string") {
        try { return JSON.parse(val); } catch (e) { return []; }
      }
      return val;
    }, z.array(z.string().uuid("Invalid employee ID")).min(1, "At least one assignee is required")),

  is_active: z.coerce.boolean().optional().default(true),

  created_by: z.string().uuid().optional(),
  created_by_name: z.string().optional(),
  created_by_email: z.string().email().optional(),
});

// ===============================
// ✅ Update Task Schema
// - allow status updates (including to "In Progress")
// - allow updating total_hours and timetaken
// ===============================
export const updateTaskSchema = z.object({
  title: z.string().min(3).max(100).optional(),

  description: z.string().optional(),
  notes: z.string().optional(),

  due_date_and_time: z
    .preprocess((val) => (val ? new Date(val) : undefined), z.date().optional())
    .optional(),

  start_date: z
    .preprocess((val) => (val ? new Date(val) : undefined), z.date().optional())
    .optional(),

  end_date: z
    .preprocess((val) => (val ? new Date(val) : undefined), z.date().optional())
    .optional(),

  // status can be changed to any allowed enum value
  status: taskStatusEnum.optional(),

  priority: taskPriorityEnum.optional(),

  // timetaken remains HH:mm:ss if provided
  timetaken: timeHHMMSS.optional(),

  // total_hours update (decimal hours)
  total_hours: z
    .number({ invalid_type_error: "total_hours must be a number" })
    .nonnegative()
    .optional(),

  project_id: z.string().uuid("Invalid project ID").optional(),

  assigned_to: z
    .preprocess((val) => {
      if (typeof val === "string") {
        try { return JSON.parse(val); } catch (e) { return []; }
      }
      return val;
    }, z.array(z.string().uuid("Invalid employee ID")).optional())
    .optional(),

  is_active: z.boolean().optional(),

  updated_by: z.string().uuid().optional(),
  updated_by_name: z.string().optional(),
  updated_by_email: z.string().email().optional(),
});
