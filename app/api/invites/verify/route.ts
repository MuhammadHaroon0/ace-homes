import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Token is required" }, { status: 400 });
  }

  const invite = await prisma.inviteToken.findUnique({
    where: { token },
  });

  if (!invite) {
    return NextResponse.json(
      { error: "Invalid invitation token" },
      { status: 404 }
    );
  }

  if (invite.usedAt) {
    return NextResponse.json(
      { error: "This invitation has already been used" },
      { status: 400 }
    );
  }

  if (invite.expiresAt < new Date()) {
    return NextResponse.json(
      { error: "This invitation has expired" },
      { status: 400 }
    );
  }

  return NextResponse.json({
    email: invite.email,
    role: invite.role,
  });
}
