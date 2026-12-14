import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requireOwnerOrApiKey } from "@/lib/api-auth";

const schema = z.object({
  name: z.string().min(1),
  clientName: z.string().optional(),
  phone: z.string().optional(),
  ownerName: z.string().optional(),
  reference: z.string().optional(),
  stage: z.enum(["TODO","IN_PROGRESS","IN_MEETING","IN_REVIEW","COMPLETED"]).optional(),
  amountRs: z.coerce.number().optional(),
  completed: z.boolean().optional(),
  paymentStatus: z.enum(["PENDING","PARTIAL","PAID"]).optional(),
  notes: z.string().optional(),
  assigneeIds: z.array(z.string()).optional(),
});

export async function GET(req: Request) {
  try {
    // allow owner or any logged-in employee (employee sees assigned only)
    const authHeader = req.headers.get("authorization");
    const apiSecret = process.env.API_SECRET;
    if (apiSecret && authHeader === `Bearer ${apiSecret}`) {
      const projects = await db.project.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          assignments: { include: { user: { select: { id: true, name: true, email: true } } } },
          _count: { select: { tasks: true } },
        },
      });
      return NextResponse.json(projects);
    }

    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const where = session.user.role === "OWNER"
      ? {}
      : { assignments: { some: { userId: session.user.id } } };

    const projects = await db.project.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        assignments: { include: { user: { select: { id: true, name: true, email: true } } } },
        _count: { select: { tasks: true } },
      },
    });
    return NextResponse.json(projects);
  } catch (e) {
    console.error("Projects GET error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const access = await requireOwnerOrApiKey(req);
    if (!access.ok) return access.response;

    const body = await req.json();
    const v = schema.safeParse(body);
    if (!v.success) return NextResponse.json({ error: "Invalid data", details: v.error.flatten() }, { status: 400 });
    const d = v.data;

    const project = await db.project.create({
      data: {
        name: d.name,
        clientName: d.clientName || null,
        phone: d.phone || null,
        ownerName: d.ownerName || null,
        reference: d.reference || null,
        stage: d.stage || "TODO",
        amountRs: d.amountRs ?? null,
        completed: d.completed ?? false,
        paymentStatus: d.paymentStatus || "PENDING",
        notes: d.notes || null,
        assignments: d.assigneeIds?.length ? {
          create: d.assigneeIds.map((userId) => ({ userId })),
        } : undefined,
      },
      include: {
        assignments: { include: { user: { select: { id: true, name: true, email: true } } } },
        _count: { select: { tasks: true } },
      },
    });

    return NextResponse.json(project, { status: 201 });
  } catch (e) {
    console.error("Projects POST error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
