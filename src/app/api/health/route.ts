import { NextResponse } from "next/server";
import { checkPortalHealth, PortalConfigError } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const status = await checkPortalHealth();
    return NextResponse.json(
      {
        ok: true,
        service: "vac-team-portal-api",
        storage: status.storage,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        service: "vac-team-portal-api",
        error:
          error instanceof PortalConfigError
            ? error.message
            : "Portal storage check failed.",
      },
      { status: 503 }
    );
  }
}
