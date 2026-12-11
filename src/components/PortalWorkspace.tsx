"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Bell,
  Bot,
  Briefcase,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  FolderKanban,
  GitBranch,
  Globe,
  HelpCircle,
  LayoutGrid,
  LogOut,
  Mail,
  Menu,
  Monitor,
  Moon,
  Newspaper,
  Palette,
  Plus,
  Send,
  Sparkles,
  Sun,
  Trash2,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import type {
  FeedTag,
  GroqModelId,
  PortalBootstrapPayload,
  PortalChatMessage,
  PortalFeedPost,
  PortalHelpMessage,
  PortalProject,
  PortalSection,
  PortalTask,
  ProjectStatus,
  PublicUser,
  TaskPriority,
  TaskStatus,
} from "@/lib/types";
import {
  AttendanceSection,
  DashboardAttendanceColumn,
} from "@/components/AttendanceSection";
import { ChatbotPanel } from "@/components/ChatbotPanel";
import {
  HelpCenterDialog,
  NewProjectDialog,
  NewTaskDialog,
  PROJECT_SECTORS,
  ProjectInfoDialog,
} from "@/components/PortalDialogs";

interface PortalWorkspaceProps {
  initialData: PortalBootstrapPayload;
  onLoggedOut: () => void;
}

const NAV_ITEMS: {
  id: PortalSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { id: "attendance", label: "Attendance", icon: Clock },
  { id: "feed", label: "Feed", icon: Newspaper },
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "tasks", label: "Tasks", icon: CheckSquare },
  { id: "assistant", label: "AI Agent", icon: Bot },
  { id: "team", label: "Team", icon: Users },
  { id: "docs", label: "Docs & Assets", icon: FileText },
  { id: "profile", label: "Profile", icon: UserCircle },
];

const PROJECT_STATUSES: ProjectStatus[] = [
  "Active",
  "In Review",
  "Planning",
  "Shipped",
];

const TASK_STATUSES: TaskStatus[] = [
  "Backlog",
  "In Progress",
  "Review",
  "Done",
];

const FEED_TAGS: FeedTag[] = [
  "Announcement",
  "Sprint Update",
  "Milestone",
  "Marketing",
  "Sales",
];

function priorityPillClass(priority: TaskPriority): string {
  switch (priority) {
    case "High":
      return "bg-rose-500/12 text-rose-600 border-rose-500/30";
    case "Medium":
      return "bg-amber-500/12 text-amber-600 border-amber-500/30";
    default:
      return "bg-sky-500/12 text-sky-600 border-sky-500/30";
  }
}

function statusPillClass(status: TaskStatus | ProjectStatus): string {
  switch (status) {
    case "Active":
    case "In Progress":
      return "bg-sky-500/12 text-sky-600 border-sky-500/30";
    case "Done":
    case "Shipped":
      return "bg-emerald-500/12 text-emerald-600 border-emerald-500/30";
    case "Review":
    case "In Review":
      return "bg-violet-500/12 text-violet-600 border-violet-500/30";
    default:
      return "bg-slate-500/12 text-slate-600 border-slate-500/30";
  }
}

type AppearanceMode = "light" | "dark" | "system";
type PortalTheme =
  | "default"
  | "indigo"
  | "ocean"
  | "forest"
  | "sunset"
  | "slate";
type PortalDensity = "comfortable" | "compact";

const THEME_OPTIONS: {
  id: PortalTheme;
  label: string;
  leftColor: string;
  rightColor: string;
}[] = [
  { id: "default", label: "Default", leftColor: "#0F172A", rightColor: "#2563EB" },
  { id: "indigo", label: "Indigo night", leftColor: "#1E1B4B", rightColor: "#6366F1" },
  { id: "ocean", label: "Ocean", leftColor: "#0C4A6E", rightColor: "#0EA5E9" },
  { id: "forest", label: "Forest", leftColor: "#064E3B", rightColor: "#10B981" },
  { id: "sunset", label: "Sunset", leftColor: "#2A1812", rightColor: "#D9531E" },
  { id: "slate", label: "Slate", leftColor: "#111827", rightColor: "#334155" },
];

const DEFAULT_APPEARANCE = {
  mode: "light" as AppearanceMode,
  theme: "slate" as PortalTheme,
  density: "comfortable" as PortalDensity,
};

function resolveColorScheme(mode: AppearanceMode): "light" | "dark" {
  if (mode === "dark") return "dark";
  if (mode === "light") return "light";
  if (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
}

function subscribeAppearance(onStoreChange: () => void) {
  window.addEventListener("vac-appearance-change", onStoreChange);
  const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
  const onSystemChange = () => {
    try {
      if (localStorage.getItem("vac-portal-mode") === "system") {
        const meta = document.querySelector<HTMLMetaElement>(
          'meta[name="color-scheme"]',
        );
        if (meta) meta.content = mq.matches ? "dark" : "light";
        onStoreChange();
      }
    } catch {
      // ignore storage failure
    }
  };
  mq?.addEventListener("change", onSystemChange);
  return () => {
    window.removeEventListener("vac-appearance-change", onStoreChange);
    mq?.removeEventListener("change", onSystemChange);
  };
}

function getClientMode(): AppearanceMode {
  try {
    const stored = localStorage.getItem("vac-portal-mode");
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored;
    }
    const legacy = localStorage.getItem("vac-portal-scheme");
    if (legacy === "dark") return "dark";
  } catch {
    // ignore
  }
  return "light";
}

function getServerMode(): AppearanceMode {
  return "light";
}

function getClientTheme(): PortalTheme {
  const attr = document.documentElement.getAttribute("data-portal-theme");
  if (
    attr === "default" ||
    attr === "indigo" ||
    attr === "ocean" ||
    attr === "forest" ||
    attr === "sunset" ||
    attr === "slate"
  ) {
    return attr;
  }
  return "slate";
}

function getServerTheme(): PortalTheme {
  return "slate";
}

function getClientDensity(): PortalDensity {
  const attr = document.documentElement.getAttribute("data-portal-density");
  return attr === "compact" ? "compact" : "comfortable";
}

function getServerDensity(): PortalDensity {
  return "comfortable";
}

export function PortalWorkspace({
  initialData,
  onLoggedOut,
}: PortalWorkspaceProps) {
  const [section, setSection] = useState<PortalSection>("dashboard");
  const [currentUser, setCurrentUser] = useState<PublicUser>(initialData.user);
  const [users, setUsers] = useState<PublicUser[]>(initialData.users);
  const [projects, setProjects] = useState<PortalProject[]>(
    initialData.projects,
  );
  const [tasks, setTasks] = useState<PortalTask[]>(initialData.tasks);
  const [feed, setFeed] = useState<PortalFeedPost[]>(initialData.feed);
  const [helpMessages, setHelpMessages] = useState<PortalHelpMessage[]>(
    initialData.helpMessages,
  );
  const [attendance] = useState(initialData.attendance);
  const [leads] = useState(initialData.leads);
  const [dashboardSector, setDashboardSector] = useState<string>("All");
  const [selectedInfoProject, setSelectedInfoProject] =
    useState<PortalProject | null>(null);

  const mode = useSyncExternalStore(
    subscribeAppearance,
    getClientMode,
    getServerMode,
  );
  const theme = useSyncExternalStore(
    subscribeAppearance,
    getClientTheme,
    getServerTheme,
  );
  const density = useSyncExternalStore(
    subscribeAppearance,
    getClientDensity,
    getServerDensity,
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>("all");
  const [projectStatusFilter, setProjectStatusFilter] = useState<string>("all");
  const [taskAssigneeFilter, setTaskAssigneeFilter] = useState<string>("all");
  const [notifOpen, setNotifOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const appearanceContainerRef = useRef<HTMLDivElement>(null);

  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const mobileDrawerRef = useRef<HTMLDialogElement>(null);

  // Feed composer state
  const [feedTag, setFeedTag] = useState<FeedTag>("Sprint Update");
  const [feedTitle, setFeedTitle] = useState("");
  const [feedBody, setFeedBody] = useState("");
  const [feedSaving, setFeedSaving] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Profile status update state
  const [statusNoteDraft, setStatusNoteDraft] = useState(
    initialData.user.statusNote,
  );
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusSavedMsg, setStatusSavedMsg] = useState<string | null>(null);

  // Groq AI Chatbot state
  const [chatMessages, setChatMessages] = useState<PortalChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [groqConfigured, setGroqConfigured] = useState<boolean | null>(null);
  const [chatModel, setChatModel] = useState<GroqModelId>(
    "llama-3.3-70b-versatile",
  );
  const [availableModels, setAvailableModels] = useState<GroqModelId[]>([
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
  ]);
  const [chatWidgetOpen, setChatWidgetOpen] = useState(false);

  const refreshGroqStatus = async () => {
    try {
      const res = await fetch("/api/chat", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        configured?: boolean;
        defaultModel?: GroqModelId;
        models?: GroqModelId[];
      };
      if (data.ok) {
        setGroqConfigured(Boolean(data.configured));
        if (data.models?.length) setAvailableModels(data.models);
        if (data.defaultModel) setChatModel(data.defaultModel);
      }
    } catch {
      // ignore offline check
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/chat", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            configured?: boolean;
            defaultModel?: GroqModelId;
            models?: GroqModelId[];
          } | null,
        ) => {
          if (cancelled || !data?.ok) return;
          setGroqConfigured(Boolean(data.configured));
          if (data.models?.length) setAvailableModels(data.models);
          if (data.defaultModel) setChatModel(data.defaultModel);
        },
      )
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSendChat = async (overrideText?: string) => {
    const promptText = (overrideText ?? chatInput).trim();
    if (!promptText || chatLoading) return;

    const userMsg: PortalChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: promptText,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    if (!overrideText) setChatInput("");
    setChatError(null);
    setChatLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: chatModel,
          messages: nextHistory.slice(-16).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        reply?: string;
        model?: string;
        missingKey?: boolean;
        error?: string;
      } | null;

      if (!res.ok || !data?.ok || !data.reply) {
        if (data?.missingKey) setGroqConfigured(false);
        setChatError(data?.error || "Unable to get a response from Groq.");
        return;
      }

      setGroqConfigured(true);
      setChatMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply!,
          createdAt: new Date().toISOString(),
          model: data.model ?? chatModel,
        },
      ]);
    } catch {
      setChatError("Network error communicating with Groq AI endpoint.");
    } finally {
      setChatLoading(false);
    }
  };

  const handleUseAsFeedDraft = (content: string) => {
    const firstLine = content.split(/\r?\n/).find((l) => l.trim()) ?? "";
    const cleanTitle = firstLine.replace(/^[#*\-\s]+|\*\*$/g, "").slice(0, 90);
    setFeedTitle(cleanTitle || "AI Sprint Summary");
    setFeedBody(content);
    setFeedTag("Sprint Update");
    setChatWidgetOpen(false);
    setSection("feed");
  };

  useEffect(() => {
    const dialog = mobileDrawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  useEffect(() => {
    if (!appearanceOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAppearanceOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        appearanceContainerRef.current &&
        !appearanceContainerRef.current.contains(e.target as Node)
      ) {
        setAppearanceOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [appearanceOpen]);

  const applyAppearance = (next: {
    mode?: AppearanceMode;
    theme?: PortalTheme;
    density?: PortalDensity;
  }) => {
    const nextMode = next.mode ?? mode;
    const nextTheme = next.theme ?? theme;
    const nextDensity = next.density ?? density;
    const resolved = resolveColorScheme(nextMode);

    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="color-scheme"]',
    );
    if (meta) meta.content = resolved;
    document.documentElement.setAttribute("data-portal-theme", nextTheme);
    document.documentElement.setAttribute("data-portal-density", nextDensity);
    try {
      localStorage.setItem("vac-portal-mode", nextMode);
      localStorage.setItem("vac-portal-scheme", resolved);
      localStorage.setItem("vac-portal-theme", nextTheme);
      localStorage.setItem("vac-portal-density", nextDensity);
    } catch {
      // ignore storage failure
    }
    window.dispatchEvent(new Event("vac-appearance-change"));
  };

  const resetOrganizationDefault = () => {
    applyAppearance(DEFAULT_APPEARANCE);
  };

  const userMap = useMemo(() => {
    const map = new Map<string, PublicUser>();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  const projectMap = useMemo(() => {
    const map = new Map<string, PortalProject>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const myOpenTasksCount = useMemo(
    () =>
      tasks.filter((t) => t.assigneeId === currentUser.id && t.status !== "Done")
        .length,
    [tasks, currentUser.id],
  );

  const visibleProjects = useMemo(() => {
    return projects.filter((p) =>
      projectStatusFilter === "all" ? true : p.status === projectStatusFilter,
    );
  }, [projects, projectStatusFilter]);

  const visibleTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (selectedProjectId !== "all" && t.projectId !== selectedProjectId) {
        return false;
      }
      if (
        taskAssigneeFilter !== "all" &&
        t.assigneeId !== taskAssigneeFilter
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, selectedProjectId, taskAssigneeFilter]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    onLoggedOut();
  };

  const handleTaskStatusChange = async (
    taskId: string,
    nextStatus: TaskStatus,
  ) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t)),
    );
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; task?: PortalTask };
      if (data.task) {
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? data.task! : t)),
        );
      }
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    const prev = tasks;
    setTasks((cur) => cur.filter((t) => t.id !== taskId));
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      setTasks(prev);
    }
  };

  const handleProjectUpdate = async (
    projectId: string,
    patch: { status?: ProjectStatus; progress?: number },
  ) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, ...patch } : p)),
    );
    const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ok?: boolean;
        project?: PortalProject;
      };
      if (data.project) {
        setProjects((prev) =>
          prev.map((p) => (p.id === projectId ? data.project! : p)),
        );
      }
    }
  };

  const handleCreateFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (feedSaving) return;
    setFeedError(null);
    setFeedSaving(true);
    try {
      const res = await fetch("/api/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tag: feedTag, title: feedTitle, body: feedBody }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        post?: PortalFeedPost;
      };
      if (!res.ok || !data.ok || !data.post) {
        setFeedError(data.error || "Unable to post update.");
        return;
      }
      setFeed((prev) => [data.post!, ...prev]);
      setFeedTitle("");
      setFeedBody("");
    } catch {
      setFeedError("Network error while posting update.");
    } finally {
      setFeedSaving(false);
    }
  };

  const handleSaveStatusNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (statusSaving) return;
    setStatusSaving(true);
    setStatusSavedMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statusNote: statusNoteDraft }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        user?: PublicUser;
      };
      if (res.ok && data.ok && data.user) {
        setCurrentUser(data.user);
        setUsers((prev) =>
          prev.map((u) => (u.id === data.user!.id ? data.user! : u)),
        );
        setStatusSavedMsg("Status note updated.");
      }
    } finally {
      setStatusSaving(false);
    }
  };

  const selectSection = (next: PortalSection) => {
    setSection(next);
    setDrawerOpen(false);
    setNotifOpen(false);
  };

  const openProjectTasks = (projectId: string) => {
    setSelectedProjectId(projectId);
    setSection("tasks");
  };

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div>
        {/* Top White Logo Box inspired by reference screenshot */}
        <div className="rounded-lg bg-white px-3 py-2.5 shadow-sm flex items-center justify-between mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/vac-logo.png"
            alt="VAC Technologies"
            className="h-8 w-auto object-contain"
          />
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#051428] text-[#26E6D9]">
            HUB
          </span>
        </div>

        <nav aria-label="Portal navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectSection(item.id)}
                aria-current={active ? "page" : undefined}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--portal-sidebar-active-bg)] text-white border-l-[3px] border-[var(--portal-sidebar-active-border)] font-semibold"
                    : "text-[#94A3B8] hover:text-white hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === "tasks" && myOpenTasksCount > 0 && (
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white/10 text-white">
                    {myOpenTasksCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Help Center Card + Logout matching screenshot */}
      <div className="space-y-4 pt-6">
        <div className="rounded-xl bg-[var(--portal-card)] border border-[var(--portal-border)] text-[var(--portal-ink)] p-4 text-center shadow-sm">
          <div className="w-9 h-9 mx-auto mb-2.5 rounded-full border border-[var(--portal-accent)]/35 bg-[var(--portal-accent-soft)] text-[var(--portal-accent-text)] flex items-center justify-center">
            <HelpCircle className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold">Help center</p>
          <p className="text-xs text-[var(--portal-muted)] mt-1 leading-relaxed">
            Any problem? send us a message
          </p>
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              setHelpOpen(true);
            }}
            className="mt-3 w-full py-2 px-3 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Go to help center
          </button>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  const activeNavLabel =
    NAV_ITEMS.find((item) => item.id === section)?.label ?? "Dashboard";

  return (
    <div className="min-h-screen flex bg-[var(--portal-bg)] text-[var(--portal-ink)]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 bg-[#111827] text-white border-r border-[#1F2937] sticky top-0 h-screen overflow-y-auto">
        {SidebarContent}
      </aside>

      {/* Mobile Navigation Drawer (<dialog> per modern-web-guidance) */}
      <dialog
        id="mobile-nav-drawer"
        ref={mobileDrawerRef}
        aria-labelledby="mobile-nav-title"
        onClose={() => setDrawerOpen(false)}
        onClick={(e) => {
          if (e.target === mobileDrawerRef.current) setDrawerOpen(false);
        }}
        className="m-0 h-dvh max-h-dvh w-[280px] bg-[#111827] text-white border-r border-[#1F2937] p-0"
      >
        <div className="flex items-center justify-between px-4 pt-3">
          <h1 id="mobile-nav-title" className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Workspace Menu
          </h1>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="p-2 rounded-lg text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {SidebarContent}
      </dialog>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-[var(--portal-card)]/95 backdrop-blur border-b border-[var(--portal-border)] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              aria-label="Open navigation menu"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[var(--portal-border)] hover:bg-[var(--portal-elevated)] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-lg font-bold tracking-tight truncate">
              {activeNavLabel}
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border border-[var(--portal-border)] text-[var(--portal-muted)]">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  initialData.storage === "postgresql"
                    ? "bg-emerald-400"
                    : "bg-sky-400"
                }`}
              />
              {initialData.storage === "postgresql"
                ? "PostgreSQL"
                : "Local Store"}
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 relative">
            {/* Dynamic Appearance Mode & Theme Popover Trigger */}
            <div ref={appearanceContainerRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setAppearanceOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-expanded={appearanceOpen}
                aria-haspopup="dialog"
                aria-label="Customize mode and UI theme"
                className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                  appearanceOpen
                    ? "border-[var(--portal-accent)] bg-[var(--portal-accent-soft)] text-[var(--portal-accent-text)]"
                    : "border-[var(--portal-border)] bg-[var(--portal-elevated)] text-[var(--portal-muted)] hover:text-[var(--portal-ink)] hover:border-[var(--portal-accent)]"
                }`}
              >
                {mode === "dark" ? (
                  <Moon className="w-4 h-4" />
                ) : mode === "system" ? (
                  <Monitor className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
              </button>

              {appearanceOpen && (
                <div
                  role="dialog"
                  aria-label="Appearance and theme selector"
                  className="absolute right-0 top-12 w-[312px] rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] shadow-2xl p-4 z-40 space-y-4"
                >
                  {/* MODE */}
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--portal-muted)] mb-2">
                      Mode
                    </p>
                    <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] p-1">
                      {(
                        [
                          { id: "light", label: "Light", icon: Sun },
                          { id: "dark", label: "Dark", icon: Moon },
                          { id: "system", label: "System", icon: Monitor },
                        ] as const
                      ).map((opt) => {
                        const MIcon = opt.icon;
                        const active = mode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => applyAppearance({ mode: opt.id })}
                            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                              active
                                ? "bg-[var(--portal-card)] border border-[var(--portal-accent)] text-[var(--portal-accent-text)] font-semibold shadow-sm"
                                : "text-[var(--portal-muted)] hover:text-[var(--portal-ink)] border border-transparent"
                            }`}
                          >
                            <MIcon className="w-3.5 h-3.5" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* THEME */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--portal-muted)]">
                        Theme
                      </p>
                      <button
                        type="button"
                        onClick={resetOrganizationDefault}
                        className="text-[11px] font-semibold text-[var(--portal-accent-text)] hover:underline cursor-pointer"
                      >
                        Use organization default
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {THEME_OPTIONS.map((t) => {
                        const selected = theme === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => applyAppearance({ theme: t.id })}
                            aria-pressed={selected}
                            className={`flex flex-col items-center gap-1.5 py-2.5 px-1.5 rounded-lg border text-center transition-colors cursor-pointer ${
                              selected
                                ? "border-[var(--portal-accent)] bg-[var(--portal-accent-soft)]"
                                : "border-transparent hover:border-[var(--portal-border)] hover:bg-[var(--portal-elevated)]"
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="w-7 h-7 rounded-full border border-white/30 shadow-sm shrink-0"
                              style={{
                                background: `linear-gradient(135deg, ${t.leftColor} 0%, ${t.leftColor} 48%, ${t.rightColor} 52%, ${t.rightColor} 100%)`,
                              }}
                            />
                            <span
                              className={`text-[11px] leading-tight truncate max-w-full ${
                                selected
                                  ? "font-semibold text-[var(--portal-accent-text)]"
                                  : "text-[var(--portal-muted)]"
                              }`}
                            >
                              {t.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* More appearance settings link */}
                  <div className="pt-2.5 border-t border-[var(--portal-border)]">
                    <button
                      type="button"
                      onClick={() => {
                        setAppearanceOpen(false);
                        selectSection("profile");
                      }}
                      className="w-full flex items-center justify-between text-xs font-semibold text-[var(--portal-accent-text)] hover:underline cursor-pointer"
                    >
                      <span>More appearance settings</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setAppearanceOpen(false);
              }}
              aria-label="Toggle recent notifications"
              className="relative w-9 h-9 rounded-full border border-[var(--portal-border)] bg-[var(--portal-elevated)] flex items-center justify-center text-[var(--portal-muted)] hover:text-[var(--portal-ink)] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--portal-accent)] text-white text-[10px] font-bold flex items-center justify-center">
                {Math.min(feed.length + leads.length, 9)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => selectSection("profile")}
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full border border-[var(--portal-border)] bg-[var(--portal-elevated)] hover:border-[var(--portal-accent)] transition-colors cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full bg-[var(--portal-accent)] text-white text-xs font-bold flex items-center justify-center">
                {currentUser.initials}
              </span>
              <span className="hidden sm:inline text-xs font-semibold">
                {currentUser.name}
              </span>
              <span className="hidden md:inline font-mono text-[10px] text-[var(--portal-accent-text)]">
                {currentUser.role}
              </span>
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] shadow-2xl p-4 z-30">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--portal-muted)]">
                    Recent Workspace Activity
                  </p>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-[var(--portal-muted)] hover:text-[var(--portal-ink)] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <div className="space-y-2.5 max-h-64 overflow-y-auto">
                  {feed.slice(0, 3).map((post) => (
                    <div
                      key={post.id}
                      className="rounded-lg bg-[var(--portal-elevated)] p-2.5 text-xs"
                    >
                      <span className="font-mono text-[10px] text-[var(--portal-accent-text)]">
                        {post.tag}
                      </span>
                      <p className="font-semibold mt-0.5">{post.title}</p>
                    </div>
                  ))}
                  {leads.length > 0 && (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs">
                      <p className="font-semibold text-emerald-300">
                        {leads.length} Website Project Lead(s) Synced
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Main View Area */}
        <main
          className={`flex-1 max-w-[1440px] w-full mx-auto ${
            density === "compact"
              ? "p-3 sm:p-4 space-y-4"
              : "p-4 sm:p-6 space-y-6"
          }`}
        >
          {/* ================= DASHBOARD VIEW ================= */}
          {section === "dashboard" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Daily Attendance & Analysis Spark Chart */}
              <div className="lg:col-span-4">
                <DashboardAttendanceColumn
                  currentUser={currentUser}
                  users={users}
                  attendance={attendance}
                  onOpenFullAnalytics={() => selectSection("attendance")}
                />
              </div>

              {/* Right Column: Clean Sector-Separated Project Cards */}
              <section className="lg:col-span-8 rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-5 sm:p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight">
                      Projects by Sector
                    </h2>
                    <p className="text-xs text-[var(--portal-muted)] mt-0.5">
                      Separated by industry domain. Select Project Info for full scope and tasks.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewProjectOpen(true)}
                    className="px-3.5 py-1.5 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Project
                  </button>
                </div>

                {/* Sector Filter Tabs */}
                <div className="flex flex-wrap items-center gap-2">
                  {["All", ...PROJECT_SECTORS].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setDashboardSector(sec)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        dashboardSector === sec
                          ? "bg-[var(--portal-accent)] border-[var(--portal-accent)] text-white"
                          : "border-[var(--portal-border)] bg-[var(--portal-elevated)] text-[var(--portal-muted)] hover:border-[var(--portal-accent)]"
                      }`}
                    >
                      {sec === "All" ? "All Sectors" : sec}
                    </button>
                  ))}
                </div>

                {/* Grouped Sector Sections */}
                <div className="space-y-6">
                  {(() => {
                    const knownSectors: string[] = [...PROJECT_SECTORS];
                    const extraSectors = Array.from(
                      new Set(
                        projects
                          .map((p) => p.category)
                          .filter((c) => !knownSectors.includes(c)),
                      ),
                    );
                    const sectorsToShow = [...knownSectors, ...extraSectors].filter(
                      (sec) => dashboardSector === "All" || sec === dashboardSector,
                    );

                    return sectorsToShow.map((sector) => {
                      const sectorProjects = projects.filter(
                        (p) => p.category === sector,
                      );
                      if (sectorProjects.length === 0) return null;

                      return (
                        <div key={sector} className="space-y-3">
                          <div className="flex items-center justify-between border-b border-[var(--portal-border)] pb-2">
                            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--portal-accent-text)]">
                              {sector}
                            </h3>
                            <span className="font-mono text-[11px] text-[var(--portal-muted)]">
                              {sectorProjects.length} project(s)
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {sectorProjects.map((project) => {
                              const lead = userMap.get(project.leadId);
                              return (
                                <article
                                  key={project.id}
                                  className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-elevated)] p-4 flex flex-col justify-between gap-4 hover:border-[var(--portal-accent)] transition-colors"
                                >
                                  <div className="space-y-3">
                                    <div className="flex items-start justify-between gap-2">
                                      <h4 className="text-sm font-bold leading-snug">
                                        {project.title}
                                      </h4>
                                      <span
                                        className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${statusPillClass(
                                          project.status,
                                        )}`}
                                      >
                                        {project.status}
                                      </span>
                                    </div>

                                    <div className="space-y-1.5 text-xs">
                                      <div className="flex items-center justify-between">
                                        <span className="text-[var(--portal-muted)]">
                                          Lead:{" "}
                                          <strong className="text-[var(--portal-ink)]">
                                            {lead?.name ?? "Team"}
                                          </strong>
                                        </span>
                                        <span className="font-mono text-[11px] font-semibold text-[var(--portal-accent-text)]">
                                          {project.progress}%
                                        </span>
                                      </div>
                                      <div className="h-1.5 w-full rounded-full bg-[var(--portal-card)] overflow-hidden">
                                        <div
                                          className="h-full rounded-full bg-[var(--portal-accent)]"
                                          style={{ width: `${project.progress}%` }}
                                        />
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => setSelectedInfoProject(project)}
                                      className="w-full py-2 px-3 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                      <span>Project Info</span>
                                      <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </section>
            </div>
          )}

          {/* ================= ATTENDANCE ANALYTICS VIEW ================= */}
          {section === "attendance" && (
            <AttendanceSection
              currentUser={currentUser}
              users={users}
              attendance={attendance}
            />
          )}

          {/* ================= FEED VIEW ================= */}
          {section === "feed" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleCreateFeed}
                className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-5 space-y-4 h-fit"
              >
                <h2 className="text-base font-bold">Post Team Announcement</h2>
                <div>
                  <label
                    htmlFor="feed-tag"
                    className="block text-xs font-semibold mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="feed-tag"
                    value={feedTag}
                    onChange={(e) => setFeedTag(e.target.value as FeedTag)}
                    className="w-full min-h-[40px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 text-sm"
                  >
                    {FEED_TAGS.map((tag) => (
                      <option key={tag} value={tag}>
                        {tag}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="feed-title"
                    className="block text-xs font-semibold mb-1"
                  >
                    Headline
                  </label>
                  <input
                    id="feed-title"
                    required
                    value={feedTitle}
                    onChange={(e) => setFeedTitle(e.target.value)}
                    placeholder="e.g., KKRTC Sprint 2 Release"
                    className="w-full min-h-[40px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="feed-body"
                    className="block text-xs font-semibold mb-1"
                  >
                    Update Details
                  </label>
                  <textarea
                    id="feed-body"
                    required
                    rows={4}
                    value={feedBody}
                    onChange={(e) => setFeedBody(e.target.value)}
                    placeholder="Share milestones, blockers, or client updates..."
                    className="w-full rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] p-3 text-sm"
                  />
                </div>
                {feedError && (
                  <p className="text-xs text-rose-400">{feedError}</p>
                )}
                <button
                  type="submit"
                  disabled={feedSaving}
                  className="w-full py-2.5 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{feedSaving ? "Posting..." : "Publish to Team Feed"}</span>
                </button>
              </form>

              <div className="lg:col-span-2 space-y-4">
                {feed.map((post) => {
                  const author = userMap.get(post.authorId);
                  return (
                    <article
                      key={post.id}
                      className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-5"
                    >
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-[var(--portal-accent)] text-white text-xs font-bold flex items-center justify-center">
                            {author?.initials ?? "VT"}
                          </span>
                          <div>
                            <p className="text-sm font-semibold">
                              {author?.name ?? "Team Member"}
                            </p>
                            <p className="text-[11px] text-[var(--portal-muted)]">
                              {author?.title ?? "VAC Technologies"}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-[10px] px-2.5 py-1 rounded-full bg-[var(--portal-elevated)] border border-[var(--portal-border)] text-[var(--portal-accent-text)]">
                          {post.tag}
                        </span>
                      </div>
                      <h3 className="text-base font-bold mt-2">{post.title}</h3>
                      <p className="text-sm text-[var(--portal-muted)] mt-1 leading-relaxed">
                        {post.body}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= PROJECTS VIEW ================= */}
          {section === "projects" && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {["all", ...PROJECT_STATUSES].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setProjectStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        projectStatusFilter === st
                          ? "bg-[var(--portal-accent)] border-[var(--portal-accent)] text-white"
                          : "border-[var(--portal-border)] bg-[var(--portal-card)] text-[var(--portal-muted)]"
                      }`}
                    >
                      {st === "all" ? "All Projects" : st}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setNewProjectOpen(true)}
                  className="px-4 py-2 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  New Project
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {visibleProjects.map((project) => {
                  const lead = userMap.get(project.leadId);
                  return (
                    <article
                      key={project.id}
                      className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-5 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--portal-accent-text)]">
                            {project.category}
                          </span>
                          <h2 className="text-lg font-bold mt-0.5">
                            {project.title}
                          </h2>
                        </div>
                        <select
                          aria-label={`Status for ${project.title}`}
                          value={project.status}
                          onChange={(e) =>
                            handleProjectUpdate(project.id, {
                              status: e.target.value as ProjectStatus,
                            })
                          }
                          className={`font-mono text-xs px-2.5 py-1 rounded-lg border cursor-pointer ${statusPillClass(
                            project.status,
                          )}`}
                        >
                          {PROJECT_STATUSES.map((s) => (
                            <option key={s} value={s} className="bg-[#0d1626] text-white">
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <p className="text-sm text-[var(--portal-muted)] leading-relaxed">
                        {project.summary}
                      </p>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--portal-muted)]">
                            Lead: <strong className="text-[var(--portal-ink)]">{lead?.name ?? "Team"}</strong>
                          </span>
                          <span className="font-mono font-semibold text-[var(--portal-accent-text)]">
                            {project.progress}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          aria-label={`Progress percentage for ${project.title}`}
                          value={project.progress}
                          onChange={(e) =>
                            handleProjectUpdate(project.id, {
                              progress: Number(e.target.value),
                            })
                          }
                          className="w-full cursor-pointer"
                        />
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {project.techStack.map((tech) => (
                          <span
                            key={tech}
                            className="font-mono text-[11px] px-2.5 py-0.5 rounded border border-[var(--portal-border)] text-[var(--portal-muted)]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-[var(--portal-border)] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3 text-xs">
                          {project.repoUrl && (
                            <a
                              href={project.repoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[var(--portal-accent-text)] hover:underline"
                            >
                              <GitBranch className="w-3.5 h-3.5" />
                              GitHub
                            </a>
                          )}
                          {project.liveUrl && (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[var(--portal-accent-text)] hover:underline"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Live App
                            </a>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => openProjectTasks(project.id)}
                          className="px-3 py-1.5 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-xs font-semibold cursor-pointer"
                        >
                          Filter Tasks
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* ================= TASKS VIEW ================= */}
          {section === "tasks" && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    aria-label="Filter tasks by project"
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="min-h-[38px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-card)] px-3 text-xs font-medium"
                  >
                    <option value="all">All Projects</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter tasks by assignee"
                    value={taskAssigneeFilter}
                    onChange={(e) => setTaskAssigneeFilter(e.target.value)}
                    className="min-h-[38px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-card)] px-3 text-xs font-medium"
                  >
                    <option value="all">All Team Members</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setNewTaskOpen(true)}
                  className="px-4 py-2 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Task
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {TASK_STATUSES.map((colStatus) => {
                  const colTasks = visibleTasks.filter(
                    (t) => t.status === colStatus,
                  );
                  return (
                    <div
                      key={colStatus}
                      className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h2 className="text-xs font-bold uppercase tracking-wider">
                          {colStatus}
                        </h2>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[var(--portal-elevated)] text-[var(--portal-accent-text)]">
                          {colTasks.length}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {colTasks.length === 0 ? (
                          <p className="text-xs text-[var(--portal-muted)] py-4 text-center border border-dashed border-[var(--portal-border)] rounded-lg">
                            No tasks here
                          </p>
                        ) : (
                          colTasks.map((task) => {
                            const proj = projectMap.get(task.projectId);
                            const owner = userMap.get(task.assigneeId);
                            return (
                              <div
                                key={task.id}
                                className="rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] p-3.5 space-y-2.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`font-mono text-[10px] px-2 py-0.5 rounded border ${priorityPillClass(
                                      task.priority,
                                    )}`}
                                  >
                                    {task.priority}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteTask(task.id)}
                                    aria-label={`Delete task ${task.title}`}
                                    className="text-[var(--portal-muted)] hover:text-rose-400 p-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <div>
                                  <p className="text-sm font-semibold leading-snug">
                                    {task.title}
                                  </p>
                                  {task.description && (
                                    <p className="text-xs text-[var(--portal-muted)] mt-1 line-clamp-2">
                                      {task.description}
                                    </p>
                                  )}
                                </div>

                                <div className="text-[11px] text-[var(--portal-muted)] space-y-0.5">
                                  <p className="truncate">
                                    Project: {proj?.title ?? "General"}
                                  </p>
                                  <p>
                                    Owner: {owner?.name ?? "Team"} · {task.dueDate}
                                  </p>
                                </div>

                                <select
                                  aria-label={`Move ${task.title} to column`}
                                  value={task.status}
                                  onChange={(e) =>
                                    handleTaskStatusChange(
                                      task.id,
                                      e.target.value as TaskStatus,
                                    )
                                  }
                                  className="w-full rounded-md border border-[var(--portal-border)] bg-[var(--portal-card)] px-2 py-1 text-xs cursor-pointer"
                                >
                                  {TASK_STATUSES.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ================= TEAM & LEADS VIEW ================= */}
          {section === "team" && (
            <div className="space-y-6">
              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {users.map((member) => {
                  const assignedCount = tasks.filter(
                    (t) => t.assigneeId === member.id && t.status !== "Done",
                  ).length;
                  const leadingCount = projects.filter(
                    (p) => p.leadId === member.id,
                  ).length;
                  return (
                    <article
                      key={member.id}
                      className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-5 flex items-start gap-4"
                    >
                      <div className="w-12 h-12 rounded-xl bg-[var(--portal-accent)] text-white font-bold flex items-center justify-center shrink-0">
                        {member.initials}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="text-base font-bold">{member.name}</h2>
                          <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-[var(--portal-elevated)] border border-[var(--portal-border)] text-[var(--portal-accent-text)]">
                            {member.role}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--portal-muted)]">
                          {member.title} · {member.email}
                        </p>
                        <p className="text-xs bg-[var(--portal-elevated)] rounded-lg px-3 py-2 border border-[var(--portal-border)]">
                          {member.statusNote}
                        </p>
                        <p className="font-mono text-[11px] text-[var(--portal-muted)] pt-1">
                          {leadingCount} project(s) led · {assignedCount} open task(s)
                        </p>
                      </div>
                    </article>
                  );
                })}
              </section>

              <section className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-5">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-base font-bold">
                      Public Website Project Inquiries
                    </h2>
                    <p className="text-xs text-[var(--portal-muted)]">
                      Synced automatically when this portal shares the website&apos;s PostgreSQL `DATABASE_URL`.
                    </p>
                  </div>
                  <Briefcase className="w-4 h-4 text-[var(--portal-accent-text)]" />
                </div>

                {leads.length === 0 ? (
                  <p className="text-xs text-[var(--portal-muted)] py-4 border border-dashed border-[var(--portal-border)] rounded-lg text-center">
                    No synced website inquiries yet in this environment. Set{" "}
                    <code className="font-mono text-[var(--portal-accent-text)]">DATABASE_URL</code>{" "}
                    to your shared PostgreSQL instance to view live website leads here.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {leads.map((lead) => (
                      <div
                        key={lead.id}
                        className="rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold text-sm">
                            {lead.name}{" "}
                            <span className="font-normal text-[var(--portal-muted)]">
                              ({lead.email})
                            </span>
                          </p>
                          <p className="text-[var(--portal-muted)] mt-1">
                            {lead.projectType} · {lead.budgetTimeline}
                          </p>
                          <p className="mt-1">{lead.details}</p>
                        </div>
                        <span className="font-mono text-[10px] px-2 py-1 rounded bg-[var(--portal-card)] border border-[var(--portal-border)] text-[var(--portal-accent-text)] self-start">
                          {lead.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ================= DOCS & ASSETS VIEW ================= */}
          {section === "docs" && (
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  title: "VAC Technologies Live Website",
                  desc: "Public corporate website deployed on Vercel with contact API and multi-language switcher.",
                  href: "https://vac-technologies-website-qwk4.vercel.app/",
                  label: "Open Live Website",
                  icon: Globe,
                },
                {
                  title: "GitHub Organization",
                  desc: "Source repositories for KKRTC Transit Utility, Technova Platform, Website, and Team Portal.",
                  href: "https://github.com/VAC-Technologies",
                  label: "Open GitHub Org",
                  icon: GitBranch,
                },
                {
                  title: "KKRTC Transit Utility Repo",
                  desc: "Flutter & Dart commuter route lookup utility engineered for Karnataka transit workflows.",
                  href: "https://github.com/VAC-Technologies/KKRTC",
                  label: "View KKRTC Repo",
                  icon: FolderKanban,
                },
                {
                  title: "Technova Platform Repo",
                  desc: "Modular Python backend automation and technical workflow engine.",
                  href: "https://github.com/VAC-Technologies/Technova",
                  label: "View Technova Repo",
                  icon: Sparkles,
                },
                {
                  title: "Official Company Contact",
                  desc: "Primary company inbox: vac.technologies.01@gmail.com · Karnataka, India · +91 73534 19383",
                  href: "mailto:vac.technologies.01@gmail.com",
                  label: "Compose Email",
                  icon: Mail,
                },
              ].map((asset) => {
                const Icon = asset.icon;
                return (
                  <article
                    key={asset.title}
                    className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-lg bg-[var(--portal-elevated)] border border-[var(--portal-border)] text-[var(--portal-accent-text)] flex items-center justify-center mb-3">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h2 className="text-base font-bold">{asset.title}</h2>
                      <p className="text-xs text-[var(--portal-muted)] mt-1.5 leading-relaxed">
                        {asset.desc}
                      </p>
                    </div>
                    <a
                      href={asset.href}
                      target={asset.href.startsWith("http") ? "_blank" : undefined}
                      rel={
                        asset.href.startsWith("http")
                          ? "noreferrer"
                          : undefined
                      }
                      className="inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-xs font-semibold"
                    >
                      <span>{asset.label}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </article>
                );
              })}
            </section>
          )}

          {/* ================= AI AGENT VIEW ================= */}
          {section === "assistant" && (
            <ChatbotPanel
              variant="page"
              userName={currentUser.name}
              userRole={currentUser.role}
              messages={chatMessages}
              input={chatInput}
              loading={chatLoading}
              error={chatError}
              groqConfigured={groqConfigured}
              model={chatModel}
              availableModels={availableModels}
              onInputChange={setChatInput}
              onModelChange={setChatModel}
              onSend={handleSendChat}
              onClear={() => {
                setChatMessages([]);
                setChatError(null);
              }}
              onRefreshStatus={refreshGroqStatus}
              onUseAsFeedDraft={handleUseAsFeedDraft}
            />
          )}

          {/* ================= PROFILE VIEW ================= */}
          {section === "profile" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-6 space-y-5 h-fit">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-[var(--portal-accent)] text-white text-lg font-bold flex items-center justify-center">
                    {currentUser.initials}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{currentUser.name}</h2>
                    <p className="text-sm text-[var(--portal-accent-text)] font-medium">
                      {currentUser.title} ({currentUser.role})
                    </p>
                    <p className="text-xs text-[var(--portal-muted)]">
                      {currentUser.email}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSaveStatusNote} className="space-y-3">
                  <label
                    htmlFor="profile-status-note"
                    className="block text-xs font-semibold"
                  >
                    Current Focus / Status Note
                  </label>
                  <input
                    id="profile-status-note"
                    value={statusNoteDraft}
                    onChange={(e) => setStatusNoteDraft(e.target.value)}
                    className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 text-sm"
                  />
                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      disabled={statusSaving}
                      className="px-4 py-2 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {statusSaving ? "Saving..." : "Save Status Note"}
                    </button>
                    {statusSavedMsg && (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-500">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {statusSavedMsg}
                      </span>
                    )}
                  </div>
                </form>
              </section>

              <section className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-6 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Palette className="w-4 h-4 text-[var(--portal-accent-text)]" />
                    <h2 className="text-base font-bold">
                      Appearance &amp; Dynamic UI Settings
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={resetOrganizationDefault}
                    className="text-xs font-semibold text-[var(--portal-accent-text)] hover:underline cursor-pointer"
                  >
                    Use organization default
                  </button>
                </div>

                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--portal-muted)] mb-2">
                    Color Mode
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "light", label: "Light", icon: Sun },
                        { id: "dark", label: "Dark", icon: Moon },
                        { id: "system", label: "System", icon: Monitor },
                      ] as const
                    ).map((opt) => {
                      const MIcon = opt.icon;
                      const active = mode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => applyAppearance({ mode: opt.id })}
                          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                            active
                              ? "border-[var(--portal-accent)] bg-[var(--portal-accent-soft)] text-[var(--portal-accent-text)]"
                              : "border-[var(--portal-border)] bg-[var(--portal-elevated)] text-[var(--portal-muted)]"
                          }`}
                        >
                          <MIcon className="w-3.5 h-3.5" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--portal-muted)] mb-2">
                    Accent Theme
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {THEME_OPTIONS.map((t) => {
                      const selected = theme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => applyAppearance({ theme: t.id })}
                          className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-lg border text-xs cursor-pointer ${
                            selected
                              ? "border-[var(--portal-accent)] bg-[var(--portal-accent-soft)] font-semibold text-[var(--portal-accent-text)]"
                              : "border-[var(--portal-border)] bg-[var(--portal-elevated)] text-[var(--portal-muted)]"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="w-7 h-7 rounded-full border border-white/30 shadow-sm"
                            style={{
                              background: `linear-gradient(135deg, ${t.leftColor} 0%, ${t.leftColor} 48%, ${t.rightColor} 52%, ${t.rightColor} 100%)`,
                            }}
                          />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--portal-muted)] mb-2">
                    Layout Density
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {(["comfortable", "compact"] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => applyAppearance({ density: d })}
                        className={`py-2 px-3 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                          density === d
                            ? "border-[var(--portal-accent)] bg-[var(--portal-accent-soft)] text-[var(--portal-accent-text)]"
                            : "border-[var(--portal-border)] bg-[var(--portal-elevated)] text-[var(--portal-muted)]"
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Native <dialog> Modals */}
      <NewProjectDialog
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        users={users}
        defaultLeadId={currentUser.id}
        onCreated={(project) => setProjects((prev) => [project, ...prev])}
      />
      <NewTaskDialog
        open={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        projects={projects}
        users={users}
        defaultAssigneeId={currentUser.id}
        onCreated={(task) => setTasks((prev) => [task, ...prev])}
      />
      <HelpCenterDialog
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        recentMessages={helpMessages}
        onSent={(msg) => setHelpMessages((prev) => [msg, ...prev])}
      />
      <ProjectInfoDialog
        project={
          selectedInfoProject
            ? (projects.find((p) => p.id === selectedInfoProject.id) ??
              selectedInfoProject)
            : null
        }
        leadName={
          selectedInfoProject
            ? (userMap.get(selectedInfoProject.leadId)?.name ?? "Team")
            : "Team"
        }
        openTasksCount={
          selectedInfoProject
            ? tasks.filter(
                (t) =>
                  t.projectId === selectedInfoProject.id && t.status !== "Done",
              ).length
            : 0
        }
        onClose={() => setSelectedInfoProject(null)}
        onOpenTasks={openProjectTasks}
        onUpdateProject={handleProjectUpdate}
      />

      {/* Floating Quick VAC AI Chatbot Widget (accessible from every tab except full AI Agent tab) */}
      {section !== "assistant" && (
        <>
          {chatWidgetOpen && (
            <ChatbotPanel
              variant="floating"
              userName={currentUser.name}
              userRole={currentUser.role}
              messages={chatMessages}
              input={chatInput}
              loading={chatLoading}
              error={chatError}
              groqConfigured={groqConfigured}
              model={chatModel}
              availableModels={availableModels}
              onInputChange={setChatInput}
              onModelChange={setChatModel}
              onSend={handleSendChat}
              onClear={() => {
                setChatMessages([]);
                setChatError(null);
              }}
              onRefreshStatus={refreshGroqStatus}
              onClose={() => setChatWidgetOpen(false)}
              onExpandToPage={() => {
                setChatWidgetOpen(false);
                selectSection("assistant");
              }}
              onUseAsFeedDraft={handleUseAsFeedDraft}
            />
          )}

          <button
            type="button"
            onClick={() => setChatWidgetOpen((v) => !v)}
            aria-expanded={chatWidgetOpen}
            aria-label={chatWidgetOpen ? "Minimize VAC AI Assistant" : "Open VAC AI Assistant"}
            className="fixed bottom-5 right-4 sm:right-6 z-40 h-11 px-4 rounded-full bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-xs font-semibold shadow-lg inline-flex items-center gap-2 transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            {chatWidgetOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{chatWidgetOpen ? "Close AI" : "Ask VAC AI"}</span>
          </button>
        </>
      )}
    </div>
  );
}
