import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid team email."),
  passcode: z.string().min(4, "Passcode must be at least 4 characters.").max(120),
});

export const createProjectSchema = z.object({
  title: z.string().trim().min(2, "Title is required.").max(140),
  category: z.string().trim().min(2, "Category is required.").max(80),
  summary: z.string().trim().min(10, "Summary must be at least 10 characters.").max(1200),
  status: z.enum(["Active", "In Review", "Planning", "Shipped"]).default("Active"),
  progress: z.coerce.number().int().min(0).max(100).default(15),
  techStack: z.array(z.string().trim().min(1).max(40)).min(1).max(10),
  repoUrl: z.string().trim().max(300).optional().default(""),
  liveUrl: z.string().trim().max(300).optional().default(""),
  leadId: z.string().trim().min(1).max(64),
  coverTheme: z.enum(["cobalt", "teal", "indigo", "amber"]).default("cobalt"),
});

export const updateProjectSchema = z.object({
  status: z.enum(["Active", "In Review", "Planning", "Shipped"]).optional(),
  progress: z.coerce.number().int().min(0).max(100).optional(),
  summary: z.string().trim().min(10).max(1200).optional(),
});

export const createTaskSchema = z.object({
  projectId: z.string().uuid("Select a valid project."),
  title: z.string().trim().min(3, "Task title must be at least 3 characters.").max(180),
  description: z.string().trim().max(2000).optional().default(""),
  status: z.enum(["Backlog", "In Progress", "Review", "Done"]).default("Backlog"),
  priority: z.enum(["High", "Medium", "Low"]).default("Medium"),
  assigneeId: z.string().trim().min(1).max(64),
  dueDate: z.string().trim().max(32).optional().default(""),
});

export const updateTaskSchema = z.object({
  status: z.enum(["Backlog", "In Progress", "Review", "Done"]).optional(),
  priority: z.enum(["High", "Medium", "Low"]).optional(),
  assigneeId: z.string().trim().min(1).max(64).optional(),
});

export const createFeedSchema = z.object({
  tag: z.enum(["Announcement", "Sprint Update", "Milestone", "Marketing", "Sales"]),
  title: z.string().trim().min(3, "Title is required.").max(160),
  body: z.string().trim().min(5, "Update message is required.").max(2000),
});

export const createHelpSchema = z.object({
  subject: z.string().trim().min(3, "Subject is required.").max(160),
  message: z.string().trim().min(8, "Describe the issue or request.").max(2000),
});

export const updateProfileSchema = z.object({
  statusNote: z.string().trim().min(2).max(180),
});

export const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z
          .string()
          .trim()
          .min(1, "Message cannot be empty.")
          .max(6000, "Message is too long."),
      })
    )
    .min(1, "Send at least one message.")
    .max(24, "Conversation window limit reached; please clear or start fresh."),
  model: z.string().trim().min(2).max(120).optional(),
});
