export type UserRole = "Founder" | "CEO" | "Marketing Head" | "BDE";

export type ProjectStatus = "Active" | "In Review" | "Planning" | "Shipped";
export type CoverTheme = "cobalt" | "teal" | "indigo" | "amber";

export type TaskStatus = "Backlog" | "In Progress" | "Review" | "Done";
export type TaskPriority = "High" | "Medium" | "Low";

export type FeedTag =
  | "Announcement"
  | "Sprint Update"
  | "Milestone"
  | "Marketing"
  | "Sales";

export type PortalSection =
  | "dashboard"
  | "attendance"
  | "feed"
  | "projects"
  | "tasks"
  | "assistant"
  | "team"
  | "docs"
  | "profile";

export interface AttendanceRecord {
  id: string;
  userId: string;
  workDate: string;
  loginAt: string;
  logoutAt: string | null;
  durationMinutes: number;
  status: "Signed In" | "Logged Out";
  sessionsCount: number;
}

export type GroqModelId = string;

export interface PortalChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  model?: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  initials: string;
  statusNote: string;
}

export interface PortalProject {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  status: ProjectStatus;
  progress: number;
  techStack: string[];
  repoUrl: string;
  liveUrl: string;
  leadId: string;
  coverTheme: CoverTheme;
  updatedAt: string;
}

export interface PortalTask {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string;
  dueDate: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PortalFeedPost {
  id: string;
  authorId: string;
  tag: FeedTag;
  title: string;
  body: string;
  createdAt: string;
}

export interface PortalHelpMessage {
  id: string;
  senderId: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface WebsiteLead {
  id: string;
  name: string;
  email: string;
  projectType: string;
  budgetTimeline: string;
  details: string;
  status: string;
  createdAt: string;
}

export interface PortalBootstrapPayload {
  user: PublicUser;
  users: PublicUser[];
  projects: PortalProject[];
  tasks: PortalTask[];
  feed: PortalFeedPost[];
  helpMessages: PortalHelpMessage[];
  attendance: AttendanceRecord[];
  leads: WebsiteLead[];
  storage: "postgresql" | "local-dev-file";
}
