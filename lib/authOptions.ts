/* eslint-disable @typescript-eslint/no-explicit-any */

import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as any,
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        }) as any;

        if (!user || !user.hashedPassword) {
          return null;
        }

        const isValidPassword = await bcrypt.compare(
          credentials.password,
          user.hashedPassword
        );

        if (!isValidPassword) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          canAccessWarehouse: user.canAccessWarehouse ?? false,
          canAccessZillow: user.canAccessZillow ?? false,
          canAccessAccounting: user.canAccessAccounting ?? false,
          canAccessForeclosure: user.canAccessForeclosure ?? false,
          foreclosureRole: user.foreclosureRole ?? "STAFF",
          foreclosureAllowedColumns: user.foreclosureAllowedColumns ?? [],
          foreclosureCanDownload: user.foreclosureCanDownload ?? false,
          foreclosureCanChangeColumnVisibility:
            user.foreclosureCanChangeColumnVisibility ?? false,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as any;
        token.id = u.id;
        token.role = u.role;
        token.canAccessWarehouse = u.canAccessWarehouse;
        token.canAccessZillow = u.canAccessZillow;
        token.canAccessAccounting = u.canAccessAccounting;
        token.canAccessForeclosure = u.canAccessForeclosure;
        token.foreclosureRole = u.foreclosureRole;
        token.foreclosureAllowedColumns = u.foreclosureAllowedColumns;
        token.foreclosureCanDownload = u.foreclosureCanDownload;
        token.foreclosureCanChangeColumnVisibility =
          u.foreclosureCanChangeColumnVisibility;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const s = session.user as any;
        s.id = token.id as string;
        s.role = token.role;
        s.canAccessWarehouse = token.canAccessWarehouse ?? false;
        s.canAccessZillow = token.canAccessZillow ?? false;
        s.canAccessAccounting = token.canAccessAccounting ?? false;
        s.canAccessForeclosure = token.canAccessForeclosure ?? false;
        s.foreclosureRole = token.foreclosureRole ?? "STAFF";
        s.foreclosureAllowedColumns = token.foreclosureAllowedColumns ?? [];
        s.foreclosureCanDownload = token.foreclosureCanDownload ?? false;
        s.foreclosureCanChangeColumnVisibility =
          token.foreclosureCanChangeColumnVisibility ?? false;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === "production"
          ? "__Secure-next-auth.session-token"
          : "next-auth.session-token",
      options: {
        domain:
          process.env.NODE_ENV === "production" ? ".acehomes.org" : undefined,
        httpOnly: true,
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
};
