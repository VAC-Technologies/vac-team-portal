"use client";

import React, { useState } from "react";
import type { PortalBootstrapPayload } from "@/lib/types";
import { LoginView } from "@/components/LoginView";
import { PortalWorkspace } from "@/components/PortalWorkspace";

interface PortalRootProps {
  initialData: PortalBootstrapPayload | null;
}

export function PortalRoot({ initialData }: PortalRootProps) {
  const [data, setData] = useState<PortalBootstrapPayload | null>(initialData);
  const [loading, setLoading] = useState(false);

  const handleLoginSuccess = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/portal", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as {
          ok?: boolean;
        } & PortalBootstrapPayload;
        if (json.ok) {
          setData({
            user: json.user,
            users: json.users,
            projects: json.projects,
            tasks: json.tasks,
            feed: json.feed,
            helpMessages: json.helpMessages,
            attendance: json.attendance ?? [],
            leads: json.leads,
            storage: json.storage,
          });
        }
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[var(--portal-bg)] text-[var(--portal-ink)]">
        <p className="text-sm font-medium text-[var(--portal-muted)]">
          Loading VAC Technologies Team Portal...
        </p>
      </main>
    );
  }

  if (!data) {
    return <LoginView onSuccess={handleLoginSuccess} />;
  }

  return (
    <PortalWorkspace
      initialData={data}
      onLoggedOut={() => setData(null)}
    />
  );
}
