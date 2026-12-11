import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { findPublicUserById, getPortalBootstrap } from "@/lib/db";
import { chatRequestSchema } from "@/lib/schemas";
import type { PortalBootstrapPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

const FALLBACK_MODELS = [
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
];

const PREFERRED_ORDER = [
  "llama-3.3-70b-versatile",
  "meta-llama/llama-4-maverick-17b-128e-instruct",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3-32b",
  "llama-3.1-8b-instant",
];

function isChatModel(id: string): boolean {
  const lower = id.toLowerCase();
  return !(
    lower.includes("whisper") ||
    lower.includes("tts") ||
    lower.includes("orpheus") ||
    lower.includes("guard") ||
    lower.includes("safeguard") ||
    lower.includes("playai")
  );
}

async function discoverGroqModels(apiKey: string): Promise<{
  models: string[];
  invalidKey: boolean;
  error?: string;
}> {
  try {
    const res = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    if (res.status === 401) {
      return {
        models: [],
        invalidKey: true,
        error: "Groq rejected the configured GROQ_API_KEY.",
      };
    }

    if (!res.ok) {
      return {
        models: FALLBACK_MODELS,
        invalidKey: false,
      };
    }

    const json = (await res.json().catch(() => null)) as {
      data?: { id?: string; active?: boolean }[];
    } | null;

    const activeIds = (json?.data ?? [])
      .filter((m) => m.id && m.active !== false && isChatModel(m.id))
      .map((m) => m.id as string);

    if (activeIds.length === 0) {
      return { models: FALLBACK_MODELS, invalidKey: false };
    }

    const sorted = [...activeIds].sort((a, b) => {
      const ia = PREFERRED_ORDER.indexOf(a);
      const ib = PREFERRED_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });

    return { models: sorted, invalidKey: false };
  } catch {
    return { models: FALLBACK_MODELS, invalidKey: false };
  }
}

function pickDefaultModel(availableModels: string[]): string {
  const configured = process.env.GROQ_MODEL?.trim();
  if (configured && availableModels.includes(configured)) {
    return configured;
  }
  return availableModels[0] ?? FALLBACK_MODELS[0];
}

function buildWorkspaceSystemPrompt(data: PortalBootstrapPayload): string {
  const userMap = new Map(data.users.map((u) => [u.id, u.name]));
  const projMap = new Map(data.projects.map((p) => [p.id, p.title]));

  const teamLines = data.users
    .map((u) => `- ${u.name} (${u.role}, ${u.title}): "${u.statusNote}"`)
    .join("\n");

  const projectLines = data.projects
    .map(
      (p) =>
        `- ${p.title} [${p.status}, ${p.progress}%] (Lead: ${
          userMap.get(p.leadId) ?? "Team"
        }, Stack: ${p.techStack.join(", ")}): ${p.summary}`
    )
    .join("\n");

  const taskLines = data.tasks
    .slice(0, 20)
    .map(
      (t) =>
        `- [${t.status} | ${t.priority}] ${t.title} — Project: ${
          projMap.get(t.projectId) ?? "General"
        }, Assignee: ${userMap.get(t.assigneeId) ?? "Unassigned"}, Due: ${
          t.dueDate || "TBD"
        }`
    )
    .join("\n");

  const feedLines = data.feed
    .slice(0, 6)
    .map(
      (f) =>
        `- [${f.tag}] ${f.title} (${userMap.get(f.authorId) ?? "Team"}): ${f.body}`
    )
    .join("\n");

  return [
    "You are the VAC Technologies AI Workspace Assistant embedded inside the internal Team Portal for VAC Technologies (Software Development & Product Innovation Company, Karnataka, India).",
    `Current signed-in user: ${data.user.name} (${data.user.role} — ${data.user.title}).`,
    "Help the user with sprint planning, project status summaries, technical architecture (Flutter/Dart, Python/FastAPI, Next.js/TypeScript, PostgreSQL), BDE/marketing drafts, and operational clarity.",
    "Be concise, structured, factual, and grounded strictly in the live workspace snapshot below whenever asked about internal projects, tasks, or team members. Never invent project metrics or tasks that are not listed.",
    "",
    "TEAM MEMBERS:",
    teamLines || "None",
    "",
    "ACTIVE PROJECTS:",
    projectLines || "None",
    "",
    "SPRINT TASKS:",
    taskLines || "None",
    "",
    "RECENT LEADERSHIP FEED:",
    feedLines || "None",
    "",
    `SYNCED WEBSITE INQUIRIES COUNT: ${data.leads.length}`,
  ].join("\n");
}

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        ok: true,
        configured: false,
        defaultModel: FALLBACK_MODELS[0],
        models: FALLBACK_MODELS,
      },
      { status: 200 }
    );
  }

  const discovery = await discoverGroqModels(apiKey);
  if (discovery.invalidKey) {
    return NextResponse.json(
      {
        ok: true,
        configured: false,
        invalidKey: true,
        error: discovery.error,
        defaultModel: FALLBACK_MODELS[0],
        models: FALLBACK_MODELS,
      },
      { status: 200 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      configured: true,
      defaultModel: pickDefaultModel(discovery.models),
      models: discovery.models,
    },
    { status: 200 }
  );
}

async function callGroqCompletion(
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: { role: "user" | "assistant"; content: string }[]
) {
  const upstream = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        temperature: 0.4,
        max_tokens: 1024,
      }),
      signal: AbortSignal.timeout(25_000),
    }
  );

  const payload = (await upstream.json().catch(() => null)) as {
    choices?: { message?: { content?: string } }[];
    error?: { message?: string; code?: string };
    model?: string;
  } | null;

  return { upstream, payload };
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const currentUser = await findPublicUserById(userId);
  if (!currentUser) {
    return NextResponse.json(
      { ok: false, error: "Session user no longer exists." },
      { status: 401 }
    );
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = chatRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message || "Invalid chat request payload.",
      },
      { status: 400 }
    );
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        ok: false,
        missingKey: true,
        error:
          "GROQ_API_KEY is not configured yet. Add GROQ_API_KEY=your_key to S:\\Projects\\vac-team-portal\\.env.local (or Vercel Environment Variables) and retry.",
      },
      { status: 503 }
    );
  }

  try {
    const workspace = await getPortalBootstrap(currentUser);
    const systemPrompt = buildWorkspaceSystemPrompt(workspace);
    const chatMessages = parsed.data.messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    let chosenModel = parsed.data.model?.trim() || FALLBACK_MODELS[0];
    let { upstream, payload } = await callGroqCompletion(
      apiKey,
      chosenModel,
      systemPrompt,
      chatMessages
    );

    if (
      !upstream.ok &&
      (upstream.status === 404 ||
        payload?.error?.code === "model_not_found" ||
        /does not exist|not have access/i.test(payload?.error?.message ?? ""))
    ) {
      const discovery = await discoverGroqModels(apiKey);
      const alternate = discovery.models.find((m) => m !== chosenModel) ?? discovery.models[0];
      if (alternate && alternate !== chosenModel) {
        chosenModel = alternate;
        const retry = await callGroqCompletion(
          apiKey,
          chosenModel,
          systemPrompt,
          chatMessages
        );
        upstream = retry.upstream;
        payload = retry.payload;
      }
    }

    if (!upstream.ok) {
      const upstreamMsg =
        payload?.error?.message ||
        `Groq API responded with status ${upstream.status}.`;
      return NextResponse.json(
        {
          ok: false,
          error:
            upstream.status === 401
              ? "Groq rejected the configured GROQ_API_KEY. Please verify your key in .env.local or deployment environment variables."
              : upstreamMsg,
        },
        { status: upstream.status === 429 ? 429 : 502 }
      );
    }

    const reply = payload?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return NextResponse.json(
        { ok: false, error: "Groq returned an empty response." },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        reply,
        model: payload?.model ?? chosenModel,
      },
      { status: 200 }
    );
  } catch (error) {
    const message =
      error instanceof Error && error.name === "TimeoutError"
        ? "Groq request timed out. Please try again."
        : "Unable to reach Groq API right now.";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
