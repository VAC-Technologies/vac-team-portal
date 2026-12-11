"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  Calendar,
  ChevronRight,
  Clock,
  LogIn,
  LogOut,
  Users,
} from "lucide-react";
import type { AttendanceRecord, PublicUser } from "@/lib/types";

function formatIstTime(iso: string | null): string {
  if (!iso) return "Active now";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return "--:--";
  }
}

function formatShortDay(workDate: string): string {
  try {
    const dt = new Date(`${workDate}T00:00:00+05:30`);
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      day: "numeric",
    }).format(dt);
  } catch {
    return workDate.slice(5);
  }
}

function formatDuration(minutes: number, status: AttendanceRecord["status"]): string {
  if (status === "Signed In" && minutes === 0) return "Live";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  return `${hrs}h ${mins}m`;
}

function effectiveMinutes(rec: AttendanceRecord): number {
  if (rec.durationMinutes > 0) return rec.durationMinutes;
  if (rec.status === "Signed In") return 60; // count active session toward live bar preview
  return 0;
}

function buildDailySeries(attendance: AttendanceRecord[], limit = 7) {
  const byDate = new Map<
    string,
    { workDate: string; totalMinutes: number; headcount: number }
  >();

  for (const rec of attendance) {
    const prev = byDate.get(rec.workDate) ?? {
      workDate: rec.workDate,
      totalMinutes: 0,
      headcount: 0,
    };
    prev.totalMinutes += effectiveMinutes(rec);
    prev.headcount += 1;
    byDate.set(rec.workDate, prev);
  }

  return Array.from(byDate.values())
    .sort((a, b) => a.workDate.localeCompare(b.workDate))
    .slice(-limit)
    .map((d) => ({
      ...d,
      hours: Number((d.totalMinutes / 60).toFixed(1)),
      shortLabel: formatShortDay(d.workDate),
    }));
}

interface DashboardAttendanceColumnProps {
  currentUser: PublicUser;
  users: PublicUser[];
  attendance: AttendanceRecord[];
  onOpenFullAnalytics: () => void;
}

export function DashboardAttendanceColumn({
  currentUser,
  users,
  attendance,
  onOpenFullAnalytics,
}: DashboardAttendanceColumnProps) {
  const todayDate = useMemo(() => {
    const mine = attendance.find((a) => a.userId === currentUser.id);
    return mine?.workDate ?? attendance[0]?.workDate ?? "";
  }, [attendance, currentUser.id]);

  const todayMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    attendance
      .filter((a) => a.workDate === todayDate)
      .forEach((a) => map.set(a.userId, a));
    return map;
  }, [attendance, todayDate]);

  const myToday = todayMap.get(currentUser.id);
  const dailySeries = useMemo(
    () => buildDailySeries(attendance, 7),
    [attendance],
  );
  const maxHours = Math.max(8, ...dailySeries.map((d) => d.hours));

  return (
    <aside
      aria-label="Daily Attendance Column"
      className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-5 flex flex-col justify-between gap-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[var(--portal-accent-soft)] text-[var(--portal-accent-text)] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold leading-tight">Attendance</h2>
              <p className="text-[11px] text-[var(--portal-muted)]">
                Auto login &amp; logout ({todayDate})
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-600">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Tracked
          </span>
        </div>

        {/* Signed-in User Live Punch Card */}
        <div className="rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--portal-muted)]">Your Check-In</span>
            <span className="font-mono font-semibold text-emerald-600">
              {myToday ? formatIstTime(myToday.loginAt) : "Auto"}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--portal-muted)]">Check-Out</span>
            <span className="font-mono text-[var(--portal-ink)]">
              {myToday?.logoutAt
                ? formatIstTime(myToday.logoutAt)
                : "Recorded on Logout"}
            </span>
          </div>
        </div>

        {/* Today's Team Presence List */}
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--portal-muted)] mb-2">
            Team Today
          </p>
          <div className="space-y-2">
            {users.map((member) => {
              const rec = todayMap.get(member.id);
              const online = rec?.status === "Signed In";
              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        online
                          ? "bg-emerald-500"
                          : rec
                            ? "bg-slate-400"
                            : "bg-slate-300"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{member.name}</p>
                      <p className="text-[10px] text-[var(--portal-muted)]">
                        {member.role}
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-mono text-[10px] shrink-0">
                    {rec ? (
                      <>
                        <p className="text-[var(--portal-ink)] font-semibold">
                          In {formatIstTime(rec.loginAt)}
                        </p>
                        <p className="text-[var(--portal-muted)]">
                          {rec.logoutAt
                            ? `Out ${formatIstTime(rec.logoutAt)}`
                            : "Online"}
                        </p>
                      </>
                    ) : (
                      <span className="text-[var(--portal-muted)]">Not in</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Compact 7-Day Daily Analysis SVG Spark Chart */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--portal-muted)]">
              Daily Hours (7d)
            </p>
            <BarChart3 className="w-3.5 h-3.5 text-[var(--portal-accent-text)]" />
          </div>
          <div className="rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] p-3">
            <svg
              viewBox="0 0 280 96"
              role="img"
              aria-label="7-day daily team attendance hours bar chart"
              className="w-full h-24 overflow-visible"
            >
              {dailySeries.map((day, idx) => {
                const slotW = 280 / Math.max(dailySeries.length, 1);
                const barW = Math.min(22, slotW * 0.58);
                const barH = Math.max(6, (day.hours / maxHours) * 60);
                const x = idx * slotW + (slotW - barW) / 2;
                const y = 72 - barH;
                return (
                  <g key={day.workDate}>
                    <title>{`${day.workDate}: ${day.hours}h (${day.headcount} member logs)`}</title>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={4}
                      fill="var(--portal-accent)"
                      opacity={idx === dailySeries.length - 1 ? 1 : 0.72}
                    />
                    <text
                      x={x + barW / 2}
                      y={88}
                      textAnchor="middle"
                      fontSize="9"
                      fill="var(--portal-muted)"
                      fontFamily="var(--font-mono)"
                    >
                      {day.shortLabel.split(" ")[0]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenFullAnalytics}
        className="w-full py-2 px-3 rounded-lg bg-[var(--portal-accent)] hover:bg-[var(--portal-accent-hover)] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
      >
        <span>Daily Analysis Graphs</span>
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </aside>
  );
}

interface AttendanceSectionProps {
  currentUser: PublicUser;
  users: PublicUser[];
  attendance: AttendanceRecord[];
}

export function AttendanceSection({
  currentUser,
  users,
  attendance,
}: AttendanceSectionProps) {
  const [memberFilter, setMemberFilter] = useState<string>("all");

  const userMap = useMemo(() => {
    const map = new Map<string, PublicUser>();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  const todayDate = useMemo(() => {
    const mine = attendance.find((a) => a.userId === currentUser.id);
    return mine?.workDate ?? attendance[0]?.workDate ?? "";
  }, [attendance, currentUser.id]);

  const dailySeries = useMemo(
    () => buildDailySeries(attendance, 7),
    [attendance],
  );
  const maxDailyHours = Math.max(10, ...dailySeries.map((d) => d.hours));

  const memberStats = useMemo(() => {
    return users.map((u) => {
      const logs = attendance.filter((a) => a.userId === u.id);
      const totalMins = logs.reduce((acc, r) => acc + effectiveMinutes(r), 0);
      return {
        user: u,
        daysPresent: logs.length,
        hours: Number((totalMins / 60).toFixed(1)),
      };
    });
  }, [users, attendance]);

  const maxMemberHours = Math.max(8, ...memberStats.map((m) => m.hours));

  const totalHours7d = dailySeries
    .reduce((acc, d) => acc + d.hours, 0)
    .toFixed(1);
  const activeTodayCount = attendance.filter(
    (a) => a.workDate === todayDate && a.status === "Signed In",
  ).length;
  const myToday = attendance.find(
    (a) => a.userId === currentUser.id && a.workDate === todayDate,
  );

  const filteredLogs = useMemo(() => {
    return attendance.filter((a) =>
      memberFilter === "all" ? true : a.userId === memberFilter,
    );
  }, [attendance, memberFilter]);

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--portal-muted)]">
            <span>Today&apos;s Check-In ({currentUser.role})</span>
            <LogIn className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-xl font-bold mt-2">
            {myToday ? formatIstTime(myToday.loginAt) : "Auto-Logged"}
          </p>
          <p className="text-[11px] text-[var(--portal-muted)] mt-1">
            Date: {todayDate} · Session active
          </p>
        </div>

        <div className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--portal-muted)]">
            <span>Online Team Today</span>
            <Users className="w-4 h-4 text-[var(--portal-accent-text)]" />
          </div>
          <p className="text-xl font-bold mt-2">
            {activeTodayCount} / {users.length}
          </p>
          <p className="text-[11px] text-[var(--portal-muted)] mt-1">
            Automatically captured at login
          </p>
        </div>

        <div className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--portal-muted)]">
            <span>Total Team Hours (7 Days)</span>
            <Clock className="w-4 h-4 text-[var(--portal-accent-text)]" />
          </div>
          <p className="text-xl font-bold mt-2">{totalHours7d} hrs</p>
          <p className="text-[11px] text-[var(--portal-muted)] mt-1">
            Across {attendance.length} logged daily records
          </p>
        </div>

        <div className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--portal-muted)]">
            <span>Auto Checkout Capture</span>
            <LogOut className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-xl font-bold mt-2">Enabled</p>
          <p className="text-[11px] text-[var(--portal-muted)] mt-1">
            Saved automatically when clicking Logout
          </p>
        </div>
      </section>

      {/* Daily Analysis Graphs */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Hours Vertical Bar Graph */}
        <div className="lg:col-span-7 rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">
                Daily Worked Hours &amp; Presence Analysis
              </h2>
              <p className="text-xs text-[var(--portal-muted)]">
                Combined hours logged per day with daily headcount indicator.
              </p>
            </div>
            <Calendar className="w-4 h-4 text-[var(--portal-accent-text)]" />
          </div>

          <div className="rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] p-4">
            <svg
              viewBox="0 0 560 220"
              role="img"
              aria-label="Daily worked hours and team presence graph over the last 7 days"
              className="w-full h-56 overflow-visible"
            >
              {/* Horizontal Reference Grid Lines */}
              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = 175 - ratio * 135;
                const val = Math.round(maxDailyHours * ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1="34"
                      y1={y}
                      x2="548"
                      y2={y}
                      stroke="var(--portal-border)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x="26"
                      y={y + 3}
                      textAnchor="end"
                      fontSize="10"
                      fill="var(--portal-muted)"
                      fontFamily="var(--font-mono)"
                    >
                      {val}h
                    </text>
                  </g>
                );
              })}

              <line
                x1="34"
                y1="175"
                x2="548"
                y2="175"
                stroke="var(--portal-border)"
              />

              {dailySeries.map((day, idx) => {
                const areaW = 510 / Math.max(dailySeries.length, 1);
                const barW = Math.min(40, areaW * 0.55);
                const barH = Math.max(8, (day.hours / maxDailyHours) * 135);
                const x = 38 + idx * areaW + (areaW - barW) / 2;
                const y = 175 - barH;
                return (
                  <g key={day.workDate}>
                    <title>{`${day.workDate}: ${day.hours} hrs across ${day.headcount} member(s)`}</title>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={6}
                      fill="var(--portal-accent)"
                      opacity={idx === dailySeries.length - 1 ? 1 : 0.8}
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 7}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="var(--portal-ink)"
                      fontFamily="var(--font-mono)"
                    >
                      {day.hours}h
                    </text>
                    <text
                      x={x + barW / 2}
                      y={195}
                      textAnchor="middle"
                      fontSize="10"
                      fill="var(--portal-muted)"
                      fontFamily="var(--font-mono)"
                    >
                      {day.shortLabel}
                    </text>
                    <text
                      x={x + barW / 2}
                      y={210}
                      textAnchor="middle"
                      fontSize="9"
                      fill="var(--portal-accent-text)"
                      fontFamily="var(--font-mono)"
                    >
                      {day.headcount} in
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Team Member Breakdown Graph */}
        <div className="lg:col-span-5 rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold">Member Hours Breakdown (7d)</h2>
            <p className="text-xs text-[var(--portal-muted)]">
              Total logged hours and active days per team member.
            </p>
          </div>

          <div className="space-y-4 pt-1">
            {memberStats.map((m) => {
              const pct = Math.min(100, Math.round((m.hours / maxMemberHours) * 100));
              return (
                <div key={m.user.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold">{m.user.name}</span>
                      <span className="ml-2 font-mono text-[10px] text-[var(--portal-muted)]">
                        {m.user.role}
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-[var(--portal-accent-text)]">
                      {m.hours}h · {m.daysPresent}d
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[var(--portal-elevated)] border border-[var(--portal-border)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--portal-accent)] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Full Attendance Log Table */}
      <section className="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-card)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Daily Login &amp; Logout History</h2>
            <p className="text-xs text-[var(--portal-muted)]">
              Exact check-in and check-out timestamps recorded in IST.
            </p>
          </div>
          <select
            aria-label="Filter attendance logs by team member"
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
            className="min-h-[38px] rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)] px-3 text-xs font-medium"
          >
            <option value="all">All Team Members</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role})
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--portal-border)]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--portal-elevated)] border-b border-[var(--portal-border)] font-mono text-[11px] text-[var(--portal-muted)]">
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Member</th>
                <th className="px-4 py-2.5">Login Time</th>
                <th className="px-4 py-2.5">Logout Time</th>
                <th className="px-4 py-2.5">Duration</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((rec) => {
                const member = userMap.get(rec.userId);
                return (
                  <tr
                    key={rec.id}
                    className="border-b border-[var(--portal-border)] last:border-0"
                  >
                    <td className="px-4 py-2.5 font-mono whitespace-nowrap">
                      {rec.workDate}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-semibold">
                        {member?.name ?? rec.userId}
                      </span>
                      <span className="ml-2 text-[11px] text-[var(--portal-muted)]">
                        {member?.role}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono whitespace-nowrap">
                      {formatIstTime(rec.loginAt)}
                    </td>
                    <td className="px-4 py-2.5 font-mono whitespace-nowrap">
                      {formatIstTime(rec.logoutAt)}
                    </td>
                    <td className="px-4 py-2.5 font-mono whitespace-nowrap">
                      {formatDuration(rec.durationMinutes, rec.status)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`font-mono text-[10px] px-2 py-0.5 rounded-full border ${
                          rec.status === "Signed In"
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                            : "border-[var(--portal-border)] bg-[var(--portal-elevated)] text-[var(--portal-muted)]"
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
