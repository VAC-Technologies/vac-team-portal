"use client";

import React, { useState } from "react";
import Image from "next/image";
import { AlertCircle, ArrowRight, Lock, Mail, ShieldCheck } from "lucide-react";

const TEAM_ACCOUNTS = [
  { name: "A. Chetan Kumar", role: "Founder", email: "chetan@vactechnologies.in" },
  { name: "Raghavendra Raju Palankar", role: "CEO", email: "raghavendra@vactechnologies.in" },
  { name: "Mallareddygari Hemalatha", role: "Marketing Head", email: "hemalatha@vactechnologies.in" },
  { name: "Namratha S B", role: "BDE", email: "namratha@vactechnologies.in" },
];

export function LoginView({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState("chetan@vactechnologies.in");
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, passcode }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;
      if (!res.ok || !data?.ok) {
        setError(data?.error || "Unable to sign in.");
        return;
      }
      onSuccess();
    } catch {
      setError("Network error while connecting to portal server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[var(--portal-bg)]">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-card)] overflow-hidden shadow-2xl">
        {/* Left Team Overview */}
        <div className="lg:col-span-5 bg-[#111827] p-7 sm:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#1F2937]">
          <div>
            <div className="inline-flex items-center rounded-lg bg-white px-3 py-1.5">
              <Image
                src="/images/vac-logo.png"
                alt="VAC Technologies"
                width={907}
                height={358}
                className="h-8 w-auto object-contain"
              />
            </div>

            <p className="mt-6 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#38BDF8]">
              Internal Team Workspace
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
              VAC Technologies Project Portal
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
              Collaborate across active software builds, sprint boards,
              marketing &amp; BDE updates, and live client pipelines.
            </p>

            <div className="mt-7 space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#94A3B8]">
                Quick-Fill Team Account
              </p>
              <div className="space-y-1.5">
                {TEAM_ACCOUNTS.map((member) => {
                  const selected = email === member.email;
                  return (
                    <button
                      key={member.email}
                      type="button"
                      onClick={() => setEmail(member.email)}
                      className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        selected
                          ? "bg-[#1E293B] border-white/80 text-white"
                          : "bg-[#192334] border-[#1F2937] text-[#CBD5E1] hover:border-white/40"
                      }`}
                    >
                      <span className="font-semibold truncate">{member.name}</span>
                      <span className="font-mono text-[10px] text-[#38BDF8] shrink-0">
                        {member.role}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-[#1E293B] flex items-center gap-2 text-xs text-[#94A3B8]">
            <ShieldCheck className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span>Role-based HMAC session &bull; Default dev passcode: <code className="text-white font-mono">VAC@2026</code></span>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <h2 className="text-xl font-bold text-[var(--portal-ink)]">
            Sign in to your workspace
          </h2>
          <p className="mt-1 text-sm text-[var(--portal-muted)]">
            Select a team profile on the left or enter your VAC Technologies email.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-semibold text-[var(--portal-ink)] mb-1.5"
              >
                Team Email
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[var(--portal-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[48px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] pl-10 pr-4 py-2.5 text-sm text-[var(--portal-ink)]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-passcode"
                className="block text-sm font-semibold text-[var(--portal-ink)] mb-1.5"
              >
                Workspace Passcode
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-[var(--portal-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="login-passcode"
                  name="passcode"
                  type="password"
                  required
                  minLength={4}
                  autoComplete="current-password"
                  placeholder="Enter team passcode"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full min-h-[48px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] pl-10 pr-4 py-2.5 text-sm text-[var(--portal-ink)]"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-500"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-lg bg-[#2E3B4E] hover:bg-[#1E293B] disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {loading ? "Signing in..." : "Enter Team Portal"}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
