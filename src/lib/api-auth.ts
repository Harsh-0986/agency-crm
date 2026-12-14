import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function requireOwnerOrApiKey(req: Request) {
  // Allow server-to-server calls with a bearer API secret
  const authHeader = req.headers.get("authorization");
  const apiSecret = process.env.API_SECRET;
  if (apiSecret && authHeader === `Bearer ${apiSecret}`) {
    return { ok: true as const, session: null };
  }

  const session = await auth();
  if (!session?.user?.id || session.user.role !== "OWNER") {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true as const, session };
}
