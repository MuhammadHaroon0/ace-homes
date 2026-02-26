// app/api/auth/signup/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  const { token, name, password } = await req.json();

  if (!token || !name || !password) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 }
    );
  }

  // Verify invite token
  const invite = await prisma.inviteToken.findUnique({ where: { token } });

  if (!invite || invite.usedAt || invite.expiresAt < new Date()) {
    return NextResponse.json(
      { error: "Invalid or expired invitation" },
      { status: 400 }
    );
  }

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: invite.email },
  });
  if (existingUser) {
    return NextResponse.json({ error: "User already exists" }, { status: 400 });
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  // ADMIN always gets full access regardless of what was stored in the invite
  const isAdmin = invite.role === "ADMIN";

  // Create user in parent app DB with all permission fields from the invite
  const user = await prisma.user.create({
    data: {
      email: invite.email,
      name,
      role: invite.role,
      hashedPassword,
      // Level-1: app access (ADMIN gets all)
      canAccessWarehouse: isAdmin || invite.canAccessWarehouse,
      canAccessZillow: isAdmin || invite.canAccessZillow,
      canAccessAccounting: isAdmin || invite.canAccessAccounting,
      canAccessForeclosure: isAdmin || invite.canAccessForeclosure,
      // Level-2: foreclosure permissions (ADMIN gets full access)
      foreclosureRole: isAdmin ? "ADMIN" : invite.foreclosureRole,
      foreclosureAllowedColumns: invite.foreclosureAllowedColumns,
      foreclosureCanDownload: isAdmin || invite.foreclosureCanDownload,
      foreclosureCanChangeColumnVisibility:
        isAdmin || invite.foreclosureCanChangeColumnVisibility,
    },
  });

  // Mark invite as used
  await prisma.inviteToken.update({
    where: { id: invite.id },
    data: { usedAt: new Date() },
  });

  // All apps share the same database, so no separate provisioning is needed.
  // The user is now accessible to the foreclosure app (and all other sub-apps)
  // via the shared DB connection.

  return NextResponse.json({ success: true, userId: user.id });
}
