"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Bell,
  Briefcase,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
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
  Moon,
  Newspaper,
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
  CoverTheme,
  FeedTag,
  PortalBootstrapPayload,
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
  HelpCenterDialog,
  NewProjectDialog,
  NewTaskDialog,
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
  { id: "feed", label: "Feed", icon: Newspaper },
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "tasks", label: "Tasks", icon: CheckSquare },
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

function coverBannerStyle(theme: CoverTheme): {
  bg: string;
  accent: string;
  badge: string;
  code: string;
} {
  switch (theme) {
    case "teal":
      return {
        bg: "from-[#06283D] via-[#0A4D68] to-[#088395]",
        accent: "#26E6D9",
        badge: "MOBILE & TRANSIT",
        code: "DART / FLUTTER",
      };
    case "indigo":
      return {
        bg: "from-[#0F172A] via-[#1E293B] to-[#1D4ED8]",
        accent: "#60A5FA",
        badge: "WEB & PLATFORM",
        code: "NEXT.JS / POSTGRES",
      };
    case "amber":
      return {
        bg: "from-[#1E1B2E] via-[#312E81] to-[#0284C7]",
        accent: "#38BDF8",
        badge: "GROWTH & BDE",
        code: "OUTREACH / GTM",
      };
    default:
      return {
        bg: "from-[#051428] via-[#0B2D52] to-[#0284C7]",
        accent: "#38BDF8",
        badge: "PYTHON & AI",
        code: "FASTAPI / WORKERS",
      };
  }
}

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

function subscribeScheme(onStoreChange: () => void) {
  window.addEventListener("vac-scheme-change", onStoreChange);
  return () => window.removeEventListener("vac-scheme-change", onStoreChange);
}

function getClientScheme(): "dark" | "light" {
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]',
  );
  return meta?.content === "dark" ? "dark" : "light";
}

function getServerScheme(): "dark" | "light" {
  return "light";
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
  const [leads] = useState(initialData.leads);

  const scheme = useSyncExternalStore(
    subscribeScheme,
    getClientScheme,
    getServerScheme,
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>("all");
  const [projectStatusFilter, setProjectStatusFilter] = useState<string>("all");
  const [taskAssigneeFilter, setTaskAssigneeFilter] = useState<string>("all");
  const [notifOpen, setNotifOpen] = useState(false);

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

  useEffect(() => {
    const dialog = mobileDrawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  const toggleScheme = () => {
    const next = scheme === "dark" ? "light" : "dark";
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="color-scheme"]',
    );
    if (meta) meta.content = next;
    try {
      localStorage.setItem("vac-portal-scheme", next);
    } catch {
      // ignore storage failure
    }
    window.dispatchEvent(new Event("vac-scheme-change"));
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
                    ? "bg-[#1E293B] text-white border-l-[3px] border-white font-semibold"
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
        <div className="rounded-xl bg-white text-slate-900 p-4 text-center shadow-sm">
          <div className="w-9 h-9 mx-auto mb-2.5 rounded-full border border-slate-300 text-slate-700 flex items-center justify-center">
            <HelpCircle className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-slate-900">Help center</p>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Any problem? send us a message
          </p>
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              setHelpOpen(true);
            }}
            className="mt-3 w-full py-2 px-3 rounded-lg bg-[#2E3B4E] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors cursor-pointer"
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
            <button
              type="button"
              onClick={toggleScheme}
              aria-label={`Switch to ${scheme === "dark" ? "light" : "dark"} mode`}
              className="w-9 h-9 rounded-full border border-[var(--portal-border)] bg-[var(--portal-elevated)] flex items-center justify-center text-[var(--portal-muted)] hover:text-[var(--portal-ink)] cursor-pointer"
            >
              {scheme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Toggle recent notifications"
              className="relative w-9 h-9 rounded-full border border-[var(--portal-border)] bg-[var(--portal-elevated)] flex items-center justify-center text-[var(--portal-muted)] hover:text-[var(--portal-ink)] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#2E3B4E] text-white text-[10px] font-bold flex items-center justify-center">
                {Math.min(feed.length + leads.length, 9)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => selectSection("profile")}
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full border border-[var(--portal-border)] bg-[var(--portal-elevated)] hover:border-[#2E3B4E] transition-colors cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full bg-[#2E3B4E] text-white text-xs font-bold flex items-center justify-center">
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
        <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-[1440px] w-full mx-auto">
          {/* ================= DASHBOARD VIEW ================= */}
          {section === "dashboard" && (
            <>
              {/* Panel 1: Featured Project Cards Grid (Screenshot Layout) */}
              <section className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight">
                      Active Company Projects
                    </h2>
                    <p className="text-xs text-[var(--portal-muted)] mt-0.5">
                      Engineering, product platforms, and client pipelines tracked for VAC Technologies.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setNewTaskOpen(true)}
                      className="px-3 py-1.5 rounded-lg border border-[var(--portal-border)] hover:border-[#2E3B4E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Task
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewProjectOpen(true)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#2E3B4E] hover:bg-[#1E293B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      New Project
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {projects.slice(0, 3).map((project) => {
                    const art = coverBannerStyle(project.coverTheme);
                    const lead = userMap.get(project.leadId);
                    const openCount = tasks.filter(
                      (t) => t.projectId === project.id && t.status !== "Done",
                    ).length;

                    return (
                      <article
                        key={project.id}
                        className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] overflow-hidden flex flex-col justify-between transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-400"
                      >
                        <div>
                          {/* Visual Graphic Header Banner */}
                          <div
                            className={`relative h-40 bg-gradient-to-br ${art.bg} p-4 flex flex-col justify-between overflow-hidden`}
                          >
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 opacity-20"
                              style={{
                                backgroundImage:
                                  "radial-gradient(#38BDF8 1px, transparent 1px)",
                                backgroundSize: "16px 16px",
                              }}
                            />
                            <div className="relative z-10 flex items-center justify-between">
                              <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-black/35 text-white border border-white/15">
                                {project.category}
                              </span>
                              <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#051428]/90 text-[#26E6D9] border border-[#26E6D9]/30">
                                {project.status}
                              </span>
                            </div>
                            <div className="relative z-10">
                              <p
                                className="font-mono text-[10px] uppercase tracking-widest mb-1"
                                style={{ color: art.accent }}
                              >
                                {project.techStack.slice(0, 2).join(" / ") || art.code}
                              </p>
                              <p className="text-lg font-extrabold text-white tracking-tight leading-tight">
                                {project.title}
                              </p>
                            </div>
                          </div>

                          {/* Card Body */}
                          <div className="p-4 space-y-3">
                            <p className="text-xs text-[var(--portal-muted)] line-clamp-2 leading-relaxed">
                              {project.summary}
                            </p>

                            {/* Progress + Metrics Row */}
                            <div className="space-y-1.5 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="text-[var(--portal-muted)]">
                                  Lead: <strong className="text-[var(--portal-ink)]">{lead?.name ?? "Team"}</strong>
                                </span>
                                <span className="font-mono text-[11px] font-semibold text-[var(--portal-accent-text)]">
                                  {project.progress}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-[var(--portal-elevated)] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#2E3B4E]"
                                  style={{ width: `${project.progress}%` }}
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-[var(--portal-muted)]">
                              <span>{openCount} open task(s)</span>
                              <span>{project.category}</span>
                            </div>

                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {project.techStack.slice(0, 4).map((tech) => (
                                <span
                                  key={tech}
                                  className="font-mono text-[10px] px-2 py-0.5 rounded border border-[var(--portal-border)] text-[var(--portal-muted)]"
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="px-4 pb-4">
                          <button
                            type="button"
                            onClick={() => openProjectTasks(project.id)}
                            className="w-full py-2 px-3 rounded-lg bg-[#2E3B4E] hover:bg-[#1E293B] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                          >
                            <span>Open Project & Tasks</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* Panel 2: Bottom Split - Active Sprint Tasks & Team Pulse */}
              <section className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight">
                      Priority Sprint Queue & Team Pulse
                    </h2>
                    <p className="text-xs text-[var(--portal-muted)] mt-0.5">
                      Quick task updates and latest announcements from leadership.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectSection("projects")}
                    className="px-3 py-1.5 rounded-lg border border-[var(--portal-border)] hover:border-[#2E3B4E] text-xs font-semibold cursor-pointer"
                  >
                    Explore all projects
                  </button>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                  {/* Tasks Snapshot (2 cols) */}
                  <div className="xl:col-span-2 space-y-2.5">
                    {tasks.slice(0, 5).map((task) => {
                      const proj = projectMap.get(task.projectId);
                      const assignee = userMap.get(task.assigneeId);
                      return (
                        <div
                          key={task.id}
                          className="rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span
                                className={`font-mono text-[10px] px-2 py-0.5 rounded border ${priorityPillClass(
                                  task.priority,
                                )}`}
                              >
                                {task.priority}
                              </span>
                              <span className="font-mono text-[10px] text-[var(--portal-muted)]">
                                {proj?.title ?? "General"}
                              </span>
                            </div>
                            <p className="text-sm font-semibold truncate">
                              {task.title}
                            </p>
                            <p className="text-xs text-[var(--portal-muted)] mt-0.5">
                              Owner: {assignee?.name ?? "Unassigned"} · Due{" "}
                              {task.dueDate}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              aria-label={`Change status for ${task.title}`}
                              value={task.status}
                              onChange={(e) =>
                                handleTaskStatusChange(
                                  task.id,
                                  e.target.value as TaskStatus,
                                )
                              }
                              className="rounded-lg border border-[var(--portal-border)] bg-[var(--portal-card)] px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                            >
                              {TASK_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Feed Snapshot (1 col) */}
                  <div className="rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold">Leadership Feed</h3>
                        <button
                          type="button"
                          onClick={() => selectSection("feed")}
                          className="text-xs text-[var(--portal-accent-text)] hover:underline cursor-pointer"
                        >
                          Post update
                        </button>
                      </div>
                      <div className="space-y-3">
                        {feed.slice(0, 3).map((post) => {
                          const author = userMap.get(post.authorId);
                          return (
                            <div
                              key={post.id}
                              className="pb-3 border-b border-[var(--portal-border)] last:border-0 last:pb-0"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[10px] text-[var(--portal-accent-text)]">
                                  {post.tag}
                                </span>
                                <span className="text-[10px] text-[var(--portal-muted)]">
                                  {author?.role ?? "Team"}
                                </span>
                              </div>
                              <p className="text-xs font-semibold mt-1">
                                {post.title}
                              </p>
                              <p className="text-[11px] text-[var(--portal-muted)] line-clamp-2 mt-0.5">
                                {post.body}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[var(--portal-border)] text-[11px] text-[var(--portal-muted)] italic">
                      &ldquo;Knowing something better than Nothing&rdquo; — VAC Technologies
                    </div>
                  </div>
                </div>
              </section>
            </>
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
                  className="w-full py-2.5 rounded-lg bg-[#2E3B4E] hover:bg-[#1E293B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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
                          <span className="w-8 h-8 rounded-full bg-[#2E3B4E] text-white text-xs font-bold flex items-center justify-center">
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
                          ? "bg-[#2E3B4E] border-[#2E3B4E] text-white"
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
                  className="px-4 py-2 rounded-lg bg-[#2E3B4E] hover:bg-[#1E293B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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
                          className="px-3 py-1.5 rounded-lg bg-[#2E3B4E] hover:bg-[#1E293B] text-white text-xs font-semibold cursor-pointer"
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
                  className="px-4 py-2 rounded-lg bg-[#2E3B4E] hover:bg-[#1E293B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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
                      <div className="w-12 h-12 rounded-xl bg-[#2E3B4E] text-white font-bold flex items-center justify-center shrink-0">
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
                      className="inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#2E3B4E] hover:bg-[#1E293B] text-white text-xs font-semibold"
                    >
                      <span>{asset.label}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </article>
                );
              })}
            </section>
          )}

          {/* ================= PROFILE VIEW ================= */}
          {section === "profile" && (
            <section className="max-w-2xl rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-6 space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#2E3B4E] text-white text-lg font-bold flex items-center justify-center">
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
                    className="px-4 py-2 rounded-lg bg-[#2E3B4E] hover:bg-[#1E293B] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {statusSaving ? "Saving..." : "Save Status Note"}
                  </button>
                  {statusSavedMsg && (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {statusSavedMsg}
                    </span>
                  )}
                </div>
              </form>
            </section>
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
    </div>
  );
}
