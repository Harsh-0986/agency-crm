import "next-auth";
import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "OWNER" | "EMPLOYEE" | "CLIENT";
      employeeId?: string;
      mustChangePassword: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role: "OWNER" | "EMPLOYEE" | "CLIENT";
    employeeId?: string;
    mustChangePassword: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: "OWNER" | "EMPLOYEE" | "CLIENT";
    employeeId?: string;
    mustChangePassword: boolean;
  }
}