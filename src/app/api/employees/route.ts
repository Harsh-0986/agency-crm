import { db } from "@/lib/db";
import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireOwnerOrApiKey } from "@/lib/api-auth";

const createEmployeeSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  employeeId: z.string().min(1),
  department: z.string().optional(),
  position: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  hireDate: z.string().optional(),
  password: z.string().min(8).optional(),
  role: z.enum(["EMPLOYEE", "CLIENT"]).optional(),
});

export async function GET(req: Request) {
  try {
    const access = await requireOwnerOrApiKey(req);
    if (!access.ok) return access.response;

    const url = new URL(req.url);
    const role = url.searchParams.get("role") === "CLIENT" ? "CLIENT" : "EMPLOYEE";
    const employees = await db.user.findMany({
      where: { role },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        employeeId: true,
        department: true,
        position: true,
        phone: true,
        address: true,
        hireDate: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json(employees);
  } catch (e) {
    console.error("Employees API error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const access = await requireOwnerOrApiKey(req);
    if (!access.ok) return access.response;
    const session = access.session;

    const body = await req.json();
    const validated = createEmployeeSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json({ error: "Invalid data", details: validated.error.flatten() }, { status: 400 });
    }

    const { name, email, employeeId, department, position, phone, address, hireDate, password, role: requestedRole } = validated.data;

    // Check if email or employeeId already exists
    const existing = await db.user.findFirst({
      where: {
        OR: [{ email }, { employeeId }],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Email or Employee ID already exists" },
        { status: 400 }
      );
    }

    // Generate default password if not provided
    const defaultPassword = password || generateDefaultPassword();
    const hashedPassword = await hash(defaultPassword, 12);

    const employee = await db.user.create({
      data: {
        name,
        email,
        employeeId,
        department,
        position,
        phone,
        address,
        hireDate: hireDate ? new Date(hireDate) : null,
        password: hashedPassword,
        role: requestedRole || "EMPLOYEE",
        mustChangePassword: true,
        createdById: session?.user?.id ?? null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        employeeId: true,
        department: true,
        position: true,
        phone: true,
        address: true,
        hireDate: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ ...employee, defaultPassword }, { status: 201 });
  } catch (e) {
    console.error("Employees API error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

function generateDefaultPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
  let password = "";
  for (let i = 0; i < 12; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}