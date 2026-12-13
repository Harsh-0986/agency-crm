import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import EmployeesClient from "./EmployeesClient";

export default async function EmployeesPage() {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  if (session.user.role !== "OWNER") {
    redirect("/dashboard");
  }

  if (session.user.mustChangePassword) {
    redirect("/change-password");
  }

  const employees = await db.user.findMany({
    where: {
      role: "EMPLOYEE",
    },
    orderBy: { createdAt: "desc" },
  });

  return <EmployeesClient session={session} employees={employees} />;
}