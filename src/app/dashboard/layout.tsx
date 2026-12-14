import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import DashboardLayout from "./DashboardLayout";

export default async function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  return <DashboardLayout session={session}>{children}</DashboardLayout>;
}