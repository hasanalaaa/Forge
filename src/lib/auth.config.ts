import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe Auth.js configuration.
 * This file MUST NOT import Prisma or any Node.js-only modules,
 * because it is used in the Edge middleware.
 */
export const authConfig = {
  pages: {
    signIn: "/login",
    newUser: "/dashboard",
    error: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isProtected = nextUrl.pathname.startsWith("/dashboard") ||
        nextUrl.pathname.startsWith("/playground") ||
        nextUrl.pathname.startsWith("/prompts") ||
        nextUrl.pathname.startsWith("/traces") ||
        nextUrl.pathname.startsWith("/evaluations") ||
        nextUrl.pathname.startsWith("/ab-testing") ||
        nextUrl.pathname.startsWith("/metrics") ||
        nextUrl.pathname.startsWith("/settings");

      if (isProtected) {
        if (isLoggedIn) return true;
        return false; // Redirect to login
      }

      // If logged in and on auth pages, redirect to dashboard
      const isAuthPage = nextUrl.pathname.startsWith("/login") ||
        nextUrl.pathname.startsWith("/register");
      if (isAuthPage && isLoggedIn) {
        return Response.redirect(new URL("/dashboard", nextUrl));
      }

      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (token.id && typeof token.id === "string") {
        session.user.id = token.id;
      }
      return session;
    },
  },
  providers: [],
  session: {
    strategy: "jwt",
  },
} satisfies NextAuthConfig;
