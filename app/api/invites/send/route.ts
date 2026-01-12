// app/api/invites/send/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import getCurrentUser from "@/app/actions/getCurrentUser";
import {
  generateInviteEmailHTML,
  generateInviteEmailText,
  generateInviteToken,
} from "@/lib/email/templates";
import { transporter } from "@/lib/email/nodemailer";

export async function POST(req: NextRequest) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (currentUser.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { email, role } = await req.json();

  if (!email || !role) {
    return NextResponse.json(
      { error: "Email and role are required" },
      { status: 400 }
    );
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    return NextResponse.json(
      { error: "User with this email already exists" },
      { status: 400 }
    );
  }

  const existingInvite = await prisma.inviteToken.findFirst({
    where: {
      email,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
  });

  if (existingInvite) {
    return NextResponse.json(
      { error: "An active invitation already exists for this email" },
      { status: 400 }
    );
  }

  const token = generateInviteToken();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

  await prisma.inviteToken.create({
    data: {
      email,
      token,
      role,
      expiresAt,
      createdById: currentUser.id,
    },
  });

  // Send email using Nodemailer
  try {
    const inviterName = currentUser.name || "Admin";
    const templateParams = {
      recipientEmail: email,
      inviterName,
      inviteToken: token,
      role,
    };

    await transporter.sendMail({
      from: `"${process.env.GMAIL_FROM_NAME || "ACE Homes"}" <${
        process.env.GMAIL_USER
      }>`,
      to: email,
      subject: "You're invited to join ACE Homes",
      html: generateInviteEmailHTML(templateParams),
      text: generateInviteEmailText(templateParams),
    });

    console.log(`✅ Invite email sent successfully to ${email}`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("❌ Failed to send invite email:", error);
    return NextResponse.json(
      { error: "Failed to send invitation email" },
      { status: 500 }
    );
  }
}
