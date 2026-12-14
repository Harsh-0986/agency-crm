import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { db } from "./db";
import { compare } from "bcryptjs";
import { z } from "zod";

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const ACCESS_TOKEN_TTL_SECONDS = 5 * 60; // 5 minutes
const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

export const { handlers, signIn, signOut, auth } = NextAuth({
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const validated = signInSchema.safeParse(credentials);
        if (!validated.success) return null;

        const { email, password } = validated.data;

        const user = await db.user.findUnique({
          where: { email },
        });

        if (!user || !user.isActive) return null;

        const isValid = await compare(password, user.password);
        if (!isValid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name ?? "",
          role: user.role,
          employeeId: user.employeeId ?? undefined,
          mustChangePassword: user.mustChangePassword,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      // Initial sign-in
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.employeeId = user.employeeId;
        token.mustChangePassword = user.mustChangePassword;
        token.accessTokenExpires = Date.now() + ACCESS_TOKEN_TTL_SECONDS * 1000;
        token.refreshTokenExpires = Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000;
        return token;
      }

      // Refresh mutable fields from DB on explicit session update
      if (trigger === "update" && token.id) {
        const dbUser = await db.user.findUnique({
          where: { id: token.id as string },
          select: { role: true, employeeId: true, mustChangePassword: true, isActive: true, name: true, email: true },
        });
        if (dbUser) {
          token.role = dbUser.role;
          token.employeeId = dbUser.employeeId ?? undefined;
          token.mustChangePassword = dbUser.mustChangePassword;
          token.name = dbUser.name;
          token.email = dbUser.email;
        }
        token.accessTokenExpires = Date.now() + ACCESS_TOKEN_TTL_SECONDS * 1000;
        return token;
      }

      const now = Date.now();
      const accessTokenExpires = (token.accessTokenExpires as number | undefined) ?? 0;

      // Legacy tokens without expiry fields: initialize refresh window
      if (!token.accessTokenExpires || !token.refreshTokenExpires) {
        token.refreshTokenExpires = now + REFRESH_TOKEN_TTL_SECONDS * 1000;
        token.accessTokenExpires = 0; // force refresh below
      }

      // Access token still valid
      if (now < accessTokenExpires) {
        return token;
      }

      // Access token expired: refresh if refresh window still valid
      if (now < ((token.refreshTokenExpires as number | undefined) ?? 0)) {
        if (token.id) {
          const dbUser = await db.user.findUnique({
            where: { id: token.id as string },
            select: { role: true, employeeId: true, mustChangePassword: true, isActive: true, name: true, email: true },
          });

          if (!dbUser || !dbUser.isActive) {
            return { ...token, error: "RefreshAccessTokenError" as const };
          }

          token.role = dbUser.role;
          token.employeeId = dbUser.employeeId ?? undefined;
          token.mustChangePassword = dbUser.mustChangePassword;
          token.name = dbUser.name;
          token.email = dbUser.email;
        }

        token.accessTokenExpires = now + ACCESS_TOKEN_TTL_SECONDS * 1000;
        return token;
      }

      // Refresh window expired
      return { ...token, id: undefined, role: undefined, error: "RefreshAccessTokenError" as const };
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "OWNER" | "EMPLOYEE" | "CLIENT";
        session.user.employeeId = token.employeeId as string | undefined;
        session.user.mustChangePassword = token.mustChangePassword as boolean;
      }
      (session as any).error = token.error;
      return session;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: REFRESH_TOKEN_TTL_SECONDS, // 7 days (refresh window)
    updateAge: 60, // check for refresh every 60s
  },
  secret: process.env.AUTH_SECRET,
  trustHost: true,
});