import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import {
  findPublicUserById,
  getPortalBootstrap,
  PortalConfigError,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    const user = await findPublicUserById(userId);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    const data = await getPortalBootstrap(user);
    return NextResponse.json({ ok: true, ...data }, { status: 200 });
  } catch (error) {
    if (error instanceof PortalConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    console.error("Portal bootstrap error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load portal workspace." },
      { status: 500 }
    );
  }
}
