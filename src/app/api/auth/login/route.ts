import { NextRequest, NextResponse } from "next/server";
import {
  sanitizeUser,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  signSessionToken,
  verifyPasscode,
} from "@/lib/auth";
import {
  findUserByEmail,
  PortalConfigError,
  recordAttendanceLogin,
} from "@/lib/db";
import { loginSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message || "Invalid email or passcode.",
      },
      { status: 400 }
    );
  }

  try {
    const user = await findUserByEmail(parsed.data.email);
    if (!user || !verifyPasscode(parsed.data.passcode, user.passwordHash)) {
      return NextResponse.json(
        { ok: false, error: "Incorrect team email or passcode." },
        { status: 401 }
      );
    }

    await recordAttendanceLogin(user.id);
    const token = signSessionToken(user.id);
    const response = NextResponse.json(
      { ok: true, user: sanitizeUser(user) },
      { status: 200 }
    );
    response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
    return response;
  } catch (error) {
    if (error instanceof PortalConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Login error:", error);
    return NextResponse.json(
      { ok: false, error: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
