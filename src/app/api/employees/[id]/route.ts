import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";

const updateEmployeeSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  employeeId: z.string().min(1).optional(),
  department: z.string().optional(),
  position: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  hireDate: z.string().optional(),
  password: z.string().min(8).optional(),
  isActive: z.boolean().optional(),
});

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "OWNER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const validated = updateEmployeeSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json({ error: "Invalid data", details: validated.error.flatten() }, { status: 400 });
    }

    const data = validated.data;

    // Check if email or employeeId conflicts with another user
    if (data.email || data.employeeId) {
      const existing = await db.user.findFirst({
        where: {
          AND: [
            { id: { not: id } },
            {
              OR: [
                ...(data.email ? [{ email: data.email }] : []),
                ...(data.employeeId ? [{ employeeId: data.employeeId }] : []),
              ],
            },
          ],
        },
      });

      if (existing) {
        return NextResponse.json(
          { error: "Email or Employee ID already exists" },
          { status: 400 }
        );
      }
    }

    const updateData: Record<string, unknown> = { ...data };

    if (data.hireDate) {
      updateData.hireDate = new Date(data.hireDate);
    }

    if (data.password) {
      updateData.password = await hash(data.password, 12);
      updateData.mustChangePassword = true;
    }

    // Remove password from updateData if not provided
    if (!data.password) {
      delete updateData.password;
    }

    const employee = await db.user.update({
      where: { id },
      data: updateData,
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

    return NextResponse.json(employee);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "OWNER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Prevent deleting self
    if (id === session.user.id) {
      return NextResponse.json({ error: "Cannot delete yourself" }, { status: 400 });
    }

    await db.user.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}