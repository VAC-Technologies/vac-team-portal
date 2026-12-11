import { NextResponse } from "next/server";
import {
  getSessionUserId,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/lib/auth";
import { recordAttendanceLogout } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const userId = await getSessionUserId();
    if (userId) {
      await recordAttendanceLogout(userId);
    }
  } catch (err) {
    console.error("Logout attendance record error:", err);
  }

  const response = NextResponse.json({ ok: true }, { status: 200 });
  response.cookies.set(SESSION_COOKIE_NAME, "", sessionCookieOptions(0));
  return response;
}
