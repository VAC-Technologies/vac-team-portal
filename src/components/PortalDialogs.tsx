"use client";

import React, { useEffect, useRef, useState } from "react";
import { ExternalLink, GitBranch, X } from "lucide-react";
import type {
  CoverTheme,
  PortalHelpMessage,
  PortalProject,
  PortalTask,
  ProjectStatus,
  PublicUser,
  TaskPriority,
  TaskStatus,
} from "@/lib/types";

export const PROJECT_SECTORS = [
  "Transportation Projects",
  "Educational Projects",
  "E-Commerce Projects",
  "Enterprise & Platforms",
] as const;

interface NewProjectDialogProps {
  open: boolean;
  onClose: () => void;
  users: PublicUser[];
  defaultLeadId: string;
  onCreated: (project: PortalProject) => void;
}

export function NewProjectDialog({
  open,
  onClose,
  users,
  defaultLeadId,
  onCreated,
}: NewProjectDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("Transportation Projects");
  const [summary, setSummary] = useState("");
  const [techInput, setTechInput] = useState("Next.js, TypeScript, PostgreSQL");
  const [repoUrl, setRepoUrl] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [leadId, setLeadId] = useState(defaultLeadId);
  const [coverTheme, setCoverTheme] = useState<CoverTheme>("cobalt");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    setSaving(true);
    try {
      const techStack = techInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          summary,
          status: "Active",
          progress: 10,
          techStack: techStack.length ? techStack : ["Full-Stack"],
          repoUrl,
          liveUrl,
          leadId,
          coverTheme,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        project?: PortalProject;
      };
      if (!res.ok || !data.ok || !data.project) {
        setError(data.error || "Failed to create project.");
        return;
      }
      onCreated(data.project);
      setTitle("");
      setSummary("");
      setRepoUrl("");
      setLiveUrl("");
      onClose();
    } catch {
      setError("Network error creating project.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="new-project-title"
      onCancel={onClose}
      className="m-auto w-[min(34rem,calc(100vw-2rem))] rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-0 text-[var(--portal-ink)] shadow-2xl"
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--portal-border)]">
        <h1 id="new-project-title" className="text-lg font-bold">
          Create New Project
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[var(--portal-muted)] hover:bg-[var(--portal-elevated)] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div>
          <label htmlFor="proj-title" className="block text-xs font-semibold mb-1">
            Project Title *
          </label>
          <input
            id="proj-title"
            required
            minLength={2}
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Fleet Analytics Dashboard"
            className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="proj-cat" className="block text-xs font-semibold mb-1">
              Project Sector *
            </label>
            <select
              id="proj-cat"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
            >
              {PROJECT_SECTORS.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="proj-lead" className="block text-xs font-semibold mb-1">
              Project Lead
            </label>
            <select
              id="proj-lead"
              value={leadId}
              onChange={(e) => setLeadId(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="proj-summary" className="block text-xs font-semibold mb-1">
            Summary *
          </label>
          <textarea
            id="proj-summary"
            required
            minLength={10}
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Core objectives, client scope, and deliverables..."
            className="w-full rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="proj-tech" className="block text-xs font-semibold mb-1">
              Tech Stack (comma-separated)
            </label>
            <input
              id="proj-tech"
              value={techInput}
              onChange={(e) => setTechInput(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="proj-theme" className="block text-xs font-semibold mb-1">
              Banner Theme
            </label>
            <select
              id="proj-theme"
              value={coverTheme}
              onChange={(e) => setCoverTheme(e.target.value as CoverTheme)}
              className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
            >
              <option value="cobalt">Cobalt Blue</option>
              <option value="teal">Electric Teal</option>
              <option value="indigo">Deep Indigo</option>
              <option value="amber">Warm Gold</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="proj-repo" className="block text-xs font-semibold mb-1">
              GitHub Repo URL
            </label>
            <input
              id="proj-repo"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/VAC-Technologies/..."
              className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="proj-live" className="block text-xs font-semibold mb-1">
              Live URL
            </label>
            <input
              id="proj-live"
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
            />
          </div>
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[var(--portal-border)] text-sm font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {saving ? "Saving..." : "Create Project"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

interface NewTaskDialogProps {
  open: boolean;
  onClose: () => void;
  projects: PortalProject[];
  users: PublicUser[];
  defaultAssigneeId: string;
  onCreated: (task: PortalTask) => void;
}

export function NewTaskDialog({
  open,
  onClose,
  projects,
  users,
  defaultAssigneeId,
  onCreated,
}: NewTaskDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const effectiveProjectId = projectId || projects[0]?.id || "";
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("Backlog");
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [assigneeId, setAssigneeId] = useState(defaultAssigneeId);
  const [dueDate, setDueDate] = useState("2026-12-20");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: effectiveProjectId,
          title,
          description,
          status,
          priority,
          assigneeId,
          dueDate,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        task?: PortalTask;
      };
      if (!res.ok || !data.ok || !data.task) {
        setError(data.error || "Failed to create task.");
        return;
      }
      onCreated(data.task);
      setTitle("");
      setDescription("");
      onClose();
    } catch {
      setError("Network error creating task.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="new-task-title"
      onCancel={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-0 text-[var(--portal-ink)] shadow-2xl"
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--portal-border)]">
        <h1 id="new-task-title" className="text-lg font-bold">
          Assign Sprint Task
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[var(--portal-muted)] hover:bg-[var(--portal-elevated)] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div>
          <label htmlFor="task-proj" className="block text-xs font-semibold mb-1">
            Project *
          </label>
          <select
            id="task-proj"
            value={effectiveProjectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="task-title" className="block text-xs font-semibold mb-1">
            Task Title *
          </label>
          <input
            id="task-title"
            required
            minLength={3}
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Finalize Flutter API integration"
            className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="task-desc" className="block text-xs font-semibold mb-1">
            Notes / Acceptance Criteria
          </label>
          <textarea
            id="task-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="task-assignee" className="block text-xs font-semibold mb-1">
              Assignee
            </label>
            <select
              id="task-assignee"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="task-priority" className="block text-xs font-semibold mb-1">
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="task-status" className="block text-xs font-semibold mb-1">
              Initial Status
            </label>
            <select
              id="task-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
            >
              <option value="Backlog">Backlog</option>
              <option value="In Progress">In Progress</option>
              <option value="Review">Review</option>
              <option value="Done">Done</option>
            </select>
          </div>
          <div>
            <label htmlFor="task-due" className="block text-xs font-semibold mb-1">
              Target Date
            </label>
            <input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
            />
          </div>
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[var(--portal-border)] text-sm font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {saving ? "Adding..." : "Add Task"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

interface HelpCenterDialogProps {
  open: boolean;
  onClose: () => void;
  recentMessages: PortalHelpMessage[];
  onSent: (msg: PortalHelpMessage) => void;
}

export function HelpCenterDialog({
  open,
  onClose,
  recentMessages,
  onSent,
}: HelpCenterDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setError(null);
    setSending(true);
    try {
      const res = await fetch("/api/help", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, message }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: PortalHelpMessage;
      };
      if (!res.ok || !data.ok || !data.message) {
        setError(data.error || "Unable to submit request.");
        return;
      }
      onSent(data.message);
      setSubject("");
      setMessage("");
    } catch {
      setError("Network error sending help message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="help-center-title"
      onCancel={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-0 text-[var(--portal-ink)] shadow-2xl"
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--portal-border)]">
        <h1 id="help-center-title" className="text-lg font-bold">
          VAC Help Center &amp; Support
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close help center"
          className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[var(--portal-muted)] hover:bg-[var(--portal-elevated)] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-6 space-y-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="help-subj" className="block text-xs font-semibold mb-1">
              Subject *
            </label>
            <input
              id="help-subj"
              required
              minLength={3}
              autoFocus
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Request repo access or Vercel env key"
              className="w-full min-h-[42px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="help-msg" className="block text-xs font-semibold mb-1">
              Message *
            </label>
            <textarea
              id="help-msg"
              required
              minLength={8}
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe what you need from the Founder or Admin..."
              className="w-full rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm"
            />
          </div>
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[var(--portal-border)] text-sm cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={sending}
              className="px-5 py-2 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {sending ? "Sending..." : "Send Message"}
            </button>
          </div>
        </form>

        {recentMessages.length > 0 && (
          <div className="pt-4 border-t border-[var(--portal-border)] space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--portal-muted)]">
              Recent Requests ({recentMessages.length})
            </p>
            <ul className="space-y-2 max-h-40 overflow-y-auto">
              {recentMessages.map((m) => (
                <li
                  key={m.id}
                  className="rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{m.subject}</span>
                    <span className="text-[var(--portal-accent-text)] font-mono text-[10px]">{m.status}</span>
                  </div>
                  <p className="mt-1 text-[var(--portal-muted)]">{m.message}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </dialog>
  );
}

interface ProjectInfoDialogProps {
  project: PortalProject | null;
  leadName: string;
  openTasksCount: number;
  onClose: () => void;
  onOpenTasks: (projectId: string) => void;
  onUpdateProject: (
    projectId: string,
    patch: { status?: ProjectStatus; progress?: number },
  ) => void;
}

export function ProjectInfoDialog({
  project,
  leadName,
  openTasksCount,
  onClose,
  onOpenTasks,
  onUpdateProject,
}: ProjectInfoDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (project && !dialog.open) {
      dialog.showModal();
    } else if (!project && dialog.open) {
      dialog.close();
    }
  }, [project]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="project-info-heading"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-full max-w-lg rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-card)] text-[var(--portal-ink)] p-0 shadow-2xl"
    >
      {project && (
        <>
          <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-[var(--portal-border)]">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--portal-accent-text)]">
                {project.category}
              </span>
              <h1 id="project-info-heading" className="text-lg font-bold mt-0.5">
                {project.title}
              </h1>
            </div>
            <button
              type="button"
              autoFocus
              onClick={onClose}
              aria-label="Close project details"
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[var(--portal-muted)] hover:bg-[var(--portal-elevated)] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="p-6 space-y-5 text-sm">
            <p className="text-[var(--portal-muted)] leading-relaxed">
              {project.summary}
            </p>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--portal-border)] bg-[var(--portal-elevated)] p-3.5 text-xs">
              <div>
                <p className="text-[var(--portal-muted)]">Project Lead</p>
                <p className="font-semibold mt-0.5">{leadName}</p>
              </div>
              <div>
                <p className="text-[var(--portal-muted)]">Open Sprint Tasks</p>
                <p className="font-semibold mt-0.5">{openTasksCount} task(s)</p>
              </div>
              <div>
                <label
                  htmlFor="info-status-select"
                  className="block text-[var(--portal-muted)] mb-1"
                >
                  Current Status
                </label>
                <select
                  id="info-status-select"
                  value={project.status}
                  onChange={(e) =>
                    onUpdateProject(project.id, {
                      status: e.target.value as ProjectStatus,
                    })
                  }
                  className="w-full rounded-md border border-[var(--portal-border)] bg-[var(--portal-card)] px-2 py-1 text-xs font-semibold cursor-pointer"
                >
                  {(["Active", "In Review", "Planning", "Shipped"] as const).map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div>
                <p className="text-[var(--portal-muted)] mb-1">
                  Progress ({project.progress}%)
                </p>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  aria-label="Update project progress"
                  value={project.progress}
                  onChange={(e) =>
                    onUpdateProject(project.id, {
                      progress: Number(e.target.value),
                    })
                  }
                  className="w-full cursor-pointer"
                />
              </div>
            </div>

            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--portal-muted)] mb-2">
                Tech Stack
              </p>
              <div className="flex flex-wrap gap-1.5">
                {project.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="font-mono text-[11px] px-2.5 py-0.5 rounded border border-[var(--portal-border)] bg-[var(--portal-elevated)] text-[var(--portal-muted)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--portal-border)] flex flex-wrap items-center justify-between gap-3">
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
                onClick={() => {
                  const pid = project.id;
                  onClose();
                  onOpenTasks(pid);
                }}
                className="px-4 py-2 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-xs font-semibold cursor-pointer"
              >
                Open Project Tasks
              </button>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
