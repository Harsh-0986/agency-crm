"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Sidebar,
  SidebarProvider,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
  SidebarFooter,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  LayoutDashboard,
  Users,
  Clock,
  LogOut,
  Menu,
  X,
  Building2,
  Moon,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Attendance", href: "/dashboard/attendance", icon: Clock },
];

const adminNavigation = [
  { name: "Team Attendance", href: "/dashboard/team-attendance", icon: Users },
  { name: "Employees", href: "/dashboard/employees", icon: Building2 },
];

interface DashboardLayoutProps {
  children: React.ReactNode;
  session: {
    user: {
      name: string | null | undefined;
      email: string | null | undefined;
      image: string | null | undefined;
      role: string;
    };
  };
}

export default function DashboardLayout({ children, session }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { setTheme } = useTheme();
  const role = session.user.role;

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const handleSignOut = async () => {
    await signOut({ callbackUrl: "/login" });
    router.push("/login");
    router.refresh();
  };

  const handleThemeToggle = () => {
    setTheme?.(typeof document !== "undefined" && document.documentElement.classList.contains("dark")
      ? "light"
      : "dark");
  };

  const isDark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");

  return (
    <SidebarProvider defaultOpen={sidebarOpen} open={sidebarOpen} onOpenChange={setSidebarOpen}>
      <div className="flex h-screen overflow-hidden">
        <Sidebar>
          <SidebarContent className="flex flex-col h-full border-r border-sidebar-border bg-sidebar">
            <SidebarHeader className="flex h-16 items-center px-4">
              <Link href="/dashboard" className="flex items-center gap-2">
                <Building2 className="h-6 w-6 text-primary" />
                <span className="font-semibold tracking-tight">Agency CRM</span>
              </Link>
            </SidebarHeader>

            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Navigation
              </SidebarGroupLabel>
              <SidebarMenu>
                {navigation.map((item) => (
                  <SidebarMenuItem key={item.name}>
                    <SidebarMenuButton isActive={isActive(item.href)}>
                      <Link href={item.href} className="flex items-center gap-2 w-full">
                        <item.icon className="h-4 w-4" />
                        {item.name}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
                {role === "OWNER" && (
                  <>
                    <SidebarSeparator className="my-2" />
                    <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Admin
                    </SidebarGroupLabel>
                    <SidebarMenu>
                      {adminNavigation.map((item) => (
                        <SidebarMenuItem key={item.name}>
                          <SidebarMenuButton isActive={isActive(item.href)}>
                            <Link href={item.href} className="flex items-center gap-2 w-full">
                              <item.icon className="h-4 w-4" />
                              {item.name}
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </>
                )}
              </SidebarMenu>
            </SidebarGroup>

            <div className="flex-1" />

            <SidebarFooter className="p-4 border-t border-sidebar-border">
              <Separator className="mb-4" />
              <div className="flex items-center gap-3 px-2">
                <Avatar className="h-9 w-9">
                  <AvatarImage src={session.user.image ?? undefined} alt="User" />
                  <AvatarFallback>
                    {session.user.name?.charAt(0)?.toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {session.user.name ?? "User"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {session.user.email ?? ""}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-full"
                  onClick={handleThemeToggle}
                  aria-label="Toggle theme"
                >
                  {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </Button>
              </div>
              <div className="mt-4 px-2">
                <DropdownMenu>
                  <DropdownMenuTrigger>
                    <Button variant="ghost" size="icon" className="w-full text-left">
                      <span className="sr-only">Open user menu</span>
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign Out
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={handleSignOut}>
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </SidebarFooter>
          </SidebarContent>
        </Sidebar>

        <main className="flex-1 overflow-y-auto bg-background">
          <div className="sticky top-0 z-20 border-b border-background/50 bg-background/80 backdrop-blur-md supports-backdrop-filter:bg-background/60">
            <div className="flex items-center justify-between px-6 py-3 lg:px-8">
              <div className="hidden lg:flex items-center gap-2">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Agency CRM
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full lg:hidden" onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}>
                  <Menu className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                  <span className="sr-only">Open user menu</span>
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z" />
                  </svg>
                </Button>
              </div>
            </div>
          </div>
          <div className="px-6 lg:px-8 pb-12">{children}</div>
        </main>
      </div>
    </SidebarProvider>
  );
}
