"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bot,
  Check,
  Copy,
  Maximize2,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { GroqModelId, PortalChatMessage } from "@/lib/types";

interface ChatbotPanelProps {
  variant: "page" | "floating";
  userName: string;
  userRole: string;
  messages: PortalChatMessage[];
  input: string;
  loading: boolean;
  error: string | null;
  groqConfigured: boolean | null;
  model: GroqModelId;
  availableModels: GroqModelId[];
  onInputChange: (val: string) => void;
  onModelChange: (model: GroqModelId) => void;
  onSend: (text?: string) => void;
  onClear: () => void;
  onRefreshStatus: () => void;
  onClose?: () => void;
  onExpandToPage?: () => void;
  onUseAsFeedDraft?: (text: string) => void;
}

const SUGGESTED_PROMPTS = [
  "Summarize all active VAC projects and progress",
  "What are my open sprint tasks right now?",
  "Draft a Leadership Feed sprint milestone update",
  "Suggest next architecture priorities for KKRTC & Technova",
];

function formatInlineSegments(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--portal-ink)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic text-[var(--portal-muted)]">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="font-mono text-[11px] px-1 py-0.5 rounded bg-[var(--portal-card)] border border-[var(--portal-border)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$/.test(line);
}

function FormattedReply({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();

    if (line.trim().startsWith("|") && line.includes("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trimEnd());
        i++;
      }
      const dataRows = tableLines.filter((l) => !isTableSeparator(l));
      if (dataRows.length > 0) {
        const headers = parseTableRow(dataRows[0]);
        const bodyRows = dataRows.slice(1).map(parseTableRow);
        blocks.push(
          <div
            key={`tbl-${i}`}
            className="overflow-x-auto rounded-lg border border-[var(--portal-border)] bg-[var(--portal-card)] my-1.5"
          >
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--portal-border)] bg-[var(--portal-elevated)]">
                  {headers.map((h, hi) => (
                    <th key={hi} className="px-3 py-2 font-bold whitespace-nowrap">
                      {formatInlineSegments(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bodyRows.map((row, ri) => (
                  <tr
                    key={ri}
                    className="border-b border-[var(--portal-border)] last:border-0"
                  >
                    {headers.map((_, ci) => (
                      <td key={ci} className="px-3 py-2 align-top">
                        {formatInlineSegments(row[ci] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }
    }

    if (!line.trim()) {
      blocks.push(<div key={`sp-${i}`} className="h-1" />);
    } else {
      const bulletMatch = line.match(/^\s*[-*•]\s+(.*)$/);
      const headingMatch = line.match(/^#{1,3}\s+(.*)$/);
      if (bulletMatch) {
        blocks.push(
          <div key={`li-${i}`} className="flex items-start gap-2 pl-1">
            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--portal-accent-text)] shrink-0" />
            <span>{formatInlineSegments(bulletMatch[1])}</span>
          </div>,
        );
      } else if (headingMatch) {
        blocks.push(
          <p key={`h-${i}`} className="font-bold text-[var(--portal-ink)] pt-1">
            {headingMatch[1]}
          </p>,
        );
      } else {
        blocks.push(<p key={`p-${i}`}>{formatInlineSegments(line)}</p>);
      }
    }
    i++;
  }

  return <div className="space-y-1.5 text-sm leading-relaxed">{blocks}</div>;
}

export function ChatbotPanel({
  variant,
  userName,
  userRole,
  messages,
  input,
  loading,
  error,
  groqConfigured,
  model,
  availableModels,
  onInputChange,
  onModelChange,
  onSend,
  onClear,
  onRefreshStatus,
  onClose,
  onExpandToPage,
  onUseAsFeedDraft,
}: ChatbotPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, loading]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1500);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    onSend();
  };

  const isFloating = variant === "floating";

  return (
    <section
      aria-label="VAC AI Assistant"
      className={
        isFloating
          ? "fixed bottom-20 right-4 sm:right-6 z-40 w-[calc(100vw-2rem)] sm:w-[400px] h-[540px] max-h-[calc(100dvh-7rem)] rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-card)] shadow-2xl flex flex-col overflow-hidden"
          : "rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] flex flex-col h-[calc(100dvh-10.5rem)] min-h-[520px] overflow-hidden"
      }
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--portal-border)] bg-[var(--portal-elevated)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[var(--portal-accent)] text-white flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold whitespace-nowrap">VAC AI Agent</h2>
              <span
                className={`inline-flex items-center gap-1 whitespace-nowrap font-mono text-[10px] px-1.5 py-0.5 rounded-full border shrink-0 ${
                  groqConfigured === true
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                    : groqConfigured === false
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-600"
                      : "border-[var(--portal-border)] text-[var(--portal-muted)]"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    groqConfigured === true
                      ? "bg-emerald-500"
                      : groqConfigured === false
                        ? "bg-amber-500"
                        : "bg-slate-400"
                  }`}
                />
                {groqConfigured === true
                  ? "Groq Ready"
                  : groqConfigured === false
                    ? "Key Needed"
                    : "Checking"}
              </span>
            </div>
            <p className="text-[11px] text-[var(--portal-muted)] truncate">
              {isFloating ? `${userName} (${userRole})` : `Workspace-aware assistant for ${userName} (${userRole})`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isFloating && (
            <select
              aria-label="Select Groq model"
              value={model}
              onChange={(e) => onModelChange(e.target.value as GroqModelId)}
              className="hidden sm:inline-block h-8 min-w-[205px] rounded-md border border-[var(--portal-border)] bg-[var(--portal-card)] px-2.5 text-[11px] font-mono cursor-pointer"
            >
              {(availableModels.length > 0 ? availableModels : [model]).map(
                (mId) => (
                  <option key={mId} value={mId}>
                    {mId}
                  </option>
                ),
              )}
            </select>
          )}

          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              title="Clear conversation"
              aria-label="Clear conversation"
              className="p-1.5 rounded-lg text-[var(--portal-muted)] hover:text-rose-500 hover:bg-[var(--portal-card)] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          {isFloating && onExpandToPage && (
            <button
              type="button"
              onClick={onExpandToPage}
              title="Open full AI Agent workspace"
              aria-label="Open full AI Agent workspace"
              className="p-1.5 rounded-lg text-[var(--portal-muted)] hover:text-[var(--portal-ink)] hover:bg-[var(--portal-card)] cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}

          {isFloating && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI assistant"
              className="p-1.5 rounded-lg text-[var(--portal-muted)] hover:text-[var(--portal-ink)] hover:bg-[var(--portal-card)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Groq Key Setup Callout if missing */}
      {groqConfigured === false && (
        <div className="mx-4 mt-3 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs space-y-1.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-amber-600">
              Add your Groq API key to enable replies
            </p>
            <button
              type="button"
              onClick={onRefreshStatus}
              className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded border border-amber-500/40 hover:bg-amber-500/15 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Re-check
            </button>
          </div>
          <p className="text-[var(--portal-muted)]">
            Paste <code className="font-mono">GROQ_API_KEY=gsk_...</code> inside{" "}
            <code className="font-mono">.env.local</code> (or Vercel Env Vars) and save.
          </p>
        </div>
      )}

      {/* Messages Area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-center items-center text-center max-w-md mx-auto space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--portal-accent-soft)] text-[var(--portal-accent-text)] flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                Ask anything about VAC Technologies
              </h3>
              <p className="text-xs text-[var(--portal-muted)] mt-1 leading-relaxed">
                Grounded in your live projects, tasks, team status notes, and feed updates via Groq inference.
              </p>
            </div>
            <div className="w-full grid grid-cols-1 gap-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSend(prompt)}
                  className="text-left text-xs px-3 py-2.5 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] hover:border-[var(--portal-accent)] transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 ${
                    isUser
                      ? "bg-[var(--portal-accent)] text-white text-sm"
                      : "border border-[var(--portal-border)] bg-[var(--portal-elevated)] text-[var(--portal-ink)]"
                  }`}
                >
                  {isUser ? (
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </p>
                  ) : (
                    <>
                      <FormattedReply content={msg.content} />
                      <div className="mt-2.5 pt-2 border-t border-[var(--portal-border)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--portal-muted)]">
                        <span className="font-mono text-[10px]">
                          {msg.model ?? "Groq"}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 hover:text-[var(--portal-ink)] cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-500" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                Copy
                              </>
                            )}
                          </button>
                          {onUseAsFeedDraft && (
                            <button
                              type="button"
                              onClick={() => onUseAsFeedDraft(msg.content)}
                              className="text-[var(--portal-accent-text)] font-semibold hover:underline cursor-pointer"
                            >
                              Draft as Feed Post
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3.5 py-2.5 text-xs text-[var(--portal-muted)] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--portal-accent-text)] animate-pulse" />
              Thinking with Groq...
            </div>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mx-4 mb-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-500 shrink-0"
        >
          {error}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleFormSubmit}
        className="p-3 border-t border-[var(--portal-border)] bg-[var(--portal-card)] flex items-end gap-2 shrink-0"
      >
        <textarea
          rows={isFloating ? 2 : 2}
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (input.trim() && !loading) onSend();
            }
          }}
          placeholder="Ask VAC AI about projects, sprint tasks, or drafts... (Enter to send)"
          aria-label="Message VAC AI Agent"
          className="flex-1 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-sm resize-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message to VAC AI"
          className="h-10 px-3.5 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span className={isFloating ? "sr-only" : ""}>Send</span>
        </button>
      </form>
    </section>
  );
}
