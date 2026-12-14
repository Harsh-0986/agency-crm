import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export const proxy = auth((req) => {
  const isLoggedIn = !!req.auth;
  const isOnLogin = req.nextUrl.pathname === "/login";
  const isOnChangePassword = req.nextUrl.pathname === "/change-password";
  const isOnApi = req.nextUrl.pathname.startsWith("/api");

  // Allow API routes and static files
  if (isOnApi) return NextResponse.next();

  // Redirect to login if not authenticated and not on login page
  if (!isLoggedIn && !isOnLogin) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  // Redirect to change-password if mustChangePassword is true and not on change-password page
  if (isLoggedIn && req.auth?.user.mustChangePassword && !isOnChangePassword) {
    return NextResponse.redirect(new URL("/change-password", req.nextUrl));
  }

  // Redirect to dashboard if already logged in and trying to access login
  if (isLoggedIn && isOnLogin) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)",
  ],
};