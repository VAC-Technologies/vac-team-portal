import { NextRequest, NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { findPublicUserById, PortalConfigError, updateUserStatusNote } from "@/lib/db";
import { updateProfileSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const user = await findPublicUserById(userId);
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Invalid status note." },
      { status: 400 }
    );
  }

  try {
    const updated = await updateUserStatusNote(user.id, parsed.data.statusNote);
    return NextResponse.json({ ok: true, user: updated }, { status: 200 });
  } catch (error) {
    if (error instanceof PortalConfigError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json({ ok: false, error: "Failed to update profile." }, { status: 500 });
  }
}
