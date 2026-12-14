import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function requireOwnerOrApiKey(req: Request) {
  // Allow server-to-server calls with a bearer API secret
  const authHeader = req.headers.get("authorization");
  const apiSecret = process.env.API_SECRET;
  if (apiSecret && authHeader === `Bearer ${apiSecret}`) {
    return { ok: true as const, session: null, via: "api-key" as const };
  }

  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Unauthorized", reason: "no_session" },
        { status: 401 }
      ),
    };
  }

  if (session.user.role === "OWNER") {
    return { ok: true as const, session, via: "session" as const };
  }

  // Fallback: token may be stale (missing role). Check DB.
  const dbUser = await db.user.findUnique({
    where: { id: session.user.id },
    select: { role: true, isActive: true },
  });

  if (dbUser?.isActive && dbUser.role === "OWNER") {
    return { ok: true as const, session, via: "session-db-fallback" as const };
  }

  return {
    ok: false as const,
    response: NextResponse.json(
      { error: "Unauthorized", reason: "not_owner", role: session.user.role ?? null },
      { status: 401 }
    ),
  };
}
