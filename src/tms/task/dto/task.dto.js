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

// ===============================
// ✅ Create Task Schema
// ===============================
export const createTaskSchema = z.object({
  title: z
    .string({ required_error: "Task title is required" })
    .min(3, "Task title must be at least 3 characters")
    .max(100, "Task title cannot exceed 100 characters"),

  description: z.string().optional(),
  notes: z.string().optional(),

  due_date_and_time: z
    .preprocess(
      (val) => (val ? new Date(val) : undefined),
      z.date().optional()
    )
    .optional(),

  start_date: z
    .preprocess(
      (val) => (val ? new Date(val) : undefined),
      z.date().optional()
    )
    .optional(),

  end_date: z
    .preprocess(
      (val) => (val ? new Date(val) : undefined),
      z.date().optional()
    )
    .optional(),

  status: taskStatusEnum.optional(),

  priority: taskPriorityEnum.optional(),

  timetaken: z
    .string()
    .regex(/^([0-1]\d|2[0-3]):([0-5]\d):([0-5]\d)$/, {
      message: "Time must be in HH:mm:ss format",
    })
    .optional(),

  project_id: z
    .string({ required_error: "Project ID is required" })
    .uuid("Invalid project ID"),

  assigned_to: z
    .string({ required_error: "Assigned employee is required" })
    .uuid("Invalid employee ID"),

  is_active: z.boolean().optional().default(true),

  created_by: z.string().uuid().optional(),
  created_by_name: z.string().optional(),
  created_by_email: z.string().email().optional(),
});

// ===============================
// ✅ Update Task Schema
// ===============================
export const updateTaskSchema = z.object({
  title: z.string().min(3).max(100).optional(),

  description: z.string().optional(),
  notes: z.string().optional(),

  due_date_and_time: z
    .preprocess(
      (val) => (val ? new Date(val) : undefined),
      z.date().optional()
    )
    .optional(),

  start_date: z
    .preprocess(
      (val) => (val ? new Date(val) : undefined),
      z.date().optional()
    )
    .optional(),

  end_date: z
    .preprocess(
      (val) => (val ? new Date(val) : undefined),
      z.date().optional()
    )
    .optional(),

  status: taskStatusEnum.optional(),

  priority: taskPriorityEnum.optional(),

  timetaken: z
    .string()
    .regex(/^([0-1]\d|2[0-3]):([0-5]\d):([0-5]\d)$/, {
      message: "Time must be in HH:mm:ss format",
    })
    .optional(),

  project_id: z.string().uuid("Invalid project ID").optional(),

  assigned_to: z.string().uuid("Invalid employee ID").optional(),

  is_active: z.boolean().optional(),

  updated_by: z.string().uuid().optional(),
  updated_by_name: z.string().optional(),
  updated_by_email: z.string().email().optional(),
});
