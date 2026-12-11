import { randomUUID } from "node:crypto";
import { hashPasscode } from "./auth";
import type {
  AttendanceRecord,
  PortalFeedPost,
  PortalHelpMessage,
  PortalProject,
  PortalTask,
  UserRole,
} from "./types";

export interface SeedUserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  initials: string;
  statusNote: string;
  passwordHash: string;
}

export function getDefaultTeamPasscode(): string {
  return process.env.PORTAL_TEAM_PASSCODE?.trim() || "VAC@2026";
}

export function buildSeedUsers(): SeedUserRecord[] {
  const passHash = hashPasscode(getDefaultTeamPasscode());
  return [
    {
      id: "usr-chetan",
      name: "A. Chetan Kumar",
      email: "chetan@vactechnologies.in",
      role: "Founder",
      title: "Founder & Principal Architect",
      initials: "CK",
      statusNote: "Reviewing Technova backend & client architecture",
      passwordHash: passHash,
    },
    {
      id: "usr-raghavendra",
      name: "Raghavendra Raju Palankar",
      email: "raghavendra@vactechnologies.in",
      role: "CEO",
      title: "Chief Executive Officer (CEO)",
      initials: "RP",
      statusNote: "Leading Q1 strategic partnerships & operations",
      passwordHash: passHash,
    },
    {
      id: "usr-hemalatha",
      name: "Mallareddygari Hemalatha",
      email: "hemalatha@vactechnologies.in",
      role: "Marketing Head",
      title: "Marketing Head",
      initials: "MH",
      statusNote: "Building brand positioning & social launch campaigns",
      passwordHash: passHash,
    },
    {
      id: "usr-namratha",
      name: "Namratha S B",
      email: "namratha@vactechnologies.in",
      role: "BDE",
      title: "Business Development Executive (BDE)",
      initials: "NS",
      statusNote: "Qualifying startup & enterprise project leads",
      passwordHash: passHash,
    },
  ];
}

export function buildSeedWorkspaceData(): {
  projects: PortalProject[];
  tasks: PortalTask[];
  feed: PortalFeedPost[];
  helpMessages: PortalHelpMessage[];
  attendance: AttendanceRecord[];
} {
  const now = new Date().toISOString();

  const pKkrtcId = randomUUID();
  const pEduId = randomUUID();
  const pEcomId = randomUUID();
  const pTechnovaId = randomUUID();
  const pWebsiteId = randomUUID();
  const pGrowthId = randomUUID();

  const projects: PortalProject[] = [
    {
      id: pKkrtcId,
      slug: "kkrtc-transit-utility",
      title: "KKRTC Transit Utility",
      category: "Transportation Projects",
      summary:
        "Mobile-first commuter and bus route lookup application engineered in Dart and Flutter for Android and iOS across Karnataka.",
      status: "Active",
      progress: 78,
      techStack: ["Flutter", "Dart", "PostgreSQL", "PostGIS"],
      repoUrl: "https://github.com/VAC-Technologies/KKRTC",
      liveUrl: "",
      leadId: "usr-chetan",
      coverTheme: "teal",
      updatedAt: now,
    },
    {
      id: pEduId,
      slug: "vac-edulearn-lms",
      title: "VAC EduLearn LMS",
      category: "Educational Projects",
      summary:
        "Modular cohort learning workspace with live bootcamps, skill tracks, student certificates, and AI study assistant integration.",
      status: "Active",
      progress: 70,
      techStack: ["Next.js", "TypeScript", "PostgreSQL", "Groq AI"],
      repoUrl: "",
      liveUrl: "",
      leadId: "usr-raghavendra",
      coverTheme: "indigo",
      updatedAt: now,
    },
    {
      id: pEcomId,
      slug: "cartpulse-commerce-engine",
      title: "CartPulse Storefront",
      category: "E-Commerce Projects",
      summary:
        "Multi-vendor retail catalog, Razorpay-ready checkout pipeline, real-time inventory sync, and merchant analytics dashboard.",
      status: "In Review",
      progress: 84,
      techStack: ["React", "FastAPI", "PostgreSQL", "Tailwind"],
      repoUrl: "",
      liveUrl: "",
      leadId: "usr-namratha",
      coverTheme: "amber",
      updatedAt: now,
    },
    {
      id: pTechnovaId,
      slug: "technova-platform",
      title: "Technova Platform",
      category: "Enterprise & Platforms",
      summary:
        "Modular Python-driven workflow automation engine and REST service layer built for technical operations and rapid extensibility.",
      status: "Active",
      progress: 65,
      techStack: ["Python", "FastAPI", "PostgreSQL", "Docker"],
      repoUrl: "https://github.com/VAC-Technologies/Technova",
      liveUrl: "",
      leadId: "usr-chetan",
      coverTheme: "cobalt",
      updatedAt: now,
    },
    {
      id: pWebsiteId,
      slug: "vac-technologies-website",
      title: "VAC Technologies Website",
      category: "Enterprise & Platforms",
      summary:
        "Multilingual company website (EN/KN/HI), Dark Mode, Engagement FAQ, and PostgreSQL project inquiry backend deployed on Vercel.",
      status: "Shipped",
      progress: 96,
      techStack: ["Next.js", "TypeScript", "Tailwind", "PostgreSQL"],
      repoUrl: "https://github.com/VAC-Technologies/vac-technologies-website",
      liveUrl: "https://vac-technologies-website-qwk4.vercel.app/",
      leadId: "usr-raghavendra",
      coverTheme: "indigo",
      updatedAt: now,
    },
    {
      id: pGrowthId,
      slug: "q1-growth-outreach",
      title: "Q1 Growth & Client Pipeline",
      category: "Enterprise & Platforms",
      summary:
        "Coordinated brand awareness campaigns, outbound startup prospecting, and proposal templates for Flutter & AI client engagements.",
      status: "Active",
      progress: 54,
      techStack: ["Brand GTM", "Outreach", "CRM Pipeline", "Proposals"],
      repoUrl: "",
      liveUrl: "https://vac-technologies-website-qwk4.vercel.app/#contact",
      leadId: "usr-hemalatha",
      coverTheme: "amber",
      updatedAt: now,
    },
  ];

  const tasks: PortalTask[] = [
    {
      id: randomUUID(),
      projectId: pKkrtcId,
      title: "Optimize route stop lookup caching for offline commuters",
      description:
        "Reduce cold-start query latency on low-connectivity corridors in North Karnataka.",
      status: "In Progress",
      priority: "High",
      assigneeId: "usr-chetan",
      dueDate: "2026-12-16",
      createdBy: "usr-chetan",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: randomUUID(),
      projectId: pWebsiteId,
      title: "Provision Neon PostgreSQL DATABASE_URL on Vercel production",
      description:
        "Attach Neon Postgres in Vercel Storage and verify /api/health returns 200 OK.",
      status: "Review",
      priority: "High",
      assigneeId: "usr-raghavendra",
      dueDate: "2026-12-12",
      createdBy: "usr-chetan",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: randomUUID(),
      projectId: pGrowthId,
      title: "Publish launch showcase posts for KKRTC & Technova on LinkedIn",
      description:
        "Highlight our Flutter mobile and Python/AI engineering capabilities with live site CTA.",
      status: "In Progress",
      priority: "Medium",
      assigneeId: "usr-hemalatha",
      dueDate: "2026-12-15",
      createdBy: "usr-raghavendra",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: randomUUID(),
      projectId: pGrowthId,
      title: "Qualify 15 Karnataka startup & SME prospects for Web MVP sprint",
      description:
        "Prepare tailored pitch decks and schedule discovery calls with Founder.",
      status: "Backlog",
      priority: "High",
      assigneeId: "usr-namratha",
      dueDate: "2026-12-18",
      createdBy: "usr-raghavendra",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: randomUUID(),
      projectId: pTechnovaId,
      title: "Add async job retry telemetry to FastAPI worker pipeline",
      description:
        "Emit structured JSON logs and job completion metrics for backend workflows.",
      status: "Done",
      priority: "Medium",
      assigneeId: "usr-chetan",
      dueDate: "2026-12-10",
      createdBy: "usr-chetan",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const feed: PortalFeedPost[] = [
    {
      id: randomUUID(),
      authorId: "usr-chetan",
      tag: "Announcement",
      title: "Welcome to the VAC Technologies Team Portal",
      body: "Use this workspace to track active builds (KKRTC, Technova, Website), assign sprint tasks, share marketing & BDE updates, and review incoming client inquiries.",
      createdAt: now,
    },
    {
      id: randomUUID(),
      authorId: "usr-raghavendra",
      tag: "Milestone",
      title: "Leadership Team & Website v1 Live",
      body: "Our multilingual company site (EN / Kannada / Hindi) and engagement FAQ are live on Vercel. Next focus: onboarding initial Q1 client MVPs.",
      createdAt: now,
    },
    {
      id: randomUUID(),
      authorId: "usr-hemalatha",
      tag: "Marketing",
      title: "Brand Kit & Offer Letter Assets Standardized",
      body: "Official VAC Technologies hexagon logo, brand palette, and role documentation are unified across web and print templates.",
      createdAt: now,
    },
  ];

  return {
    projects,
    tasks,
    feed,
    helpMessages: [],
    attendance: buildSeedAttendanceData(),
  };
}

export function getIstWorkDate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function buildSeedAttendanceData(): AttendanceRecord[] {
  const userIds = [
    "usr-chetan",
    "usr-raghavendra",
    "usr-hemalatha",
    "usr-namratha",
  ];
  const durations = [
    [495, 450, 420, 480],
    [510, 465, 435, 445],
    [470, 480, 0, 460],
    [525, 440, 415, 495],
    [485, 470, 450, 0],
    [440, 425, 410, 430],
  ];

  const records: AttendanceRecord[] = [];
  const todayMs = Date.now();

  for (let daysAgo = 6; daysAgo >= 1; daysAgo--) {
    const dayDate = new Date(todayMs - daysAgo * 86_400_000);
    const workDate = getIstWorkDate(dayDate);
    const rowDurs = durations[6 - daysAgo] ?? [460, 440, 420, 450];

    userIds.forEach((userId, idx) => {
      const mins = rowDurs[idx] ?? 0;
      if (mins <= 0) return;

      const loginHour = 9 + (idx % 2);
      const loginMin = 5 + ((daysAgo * 7 + idx * 11) % 35);
      const loginIso = `${workDate}T${String(loginHour).padStart(2, "0")}:${String(
        loginMin,
      ).padStart(2, "0")}:00+05:30`;
      const loginMs = new Date(loginIso).getTime();
      const logoutIso = new Date(loginMs + mins * 60_000).toISOString();

      records.push({
        id: randomUUID(),
        userId,
        workDate,
        loginAt: new Date(loginMs).toISOString(),
        logoutAt: logoutIso,
        durationMinutes: mins,
        status: "Logged Out",
        sessionsCount: 1,
      });
    });
  }

  return records;
}
