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
import { UserRole, ForeclosureRole } from "@prisma/client";

export async function POST(req: NextRequest) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (currentUser.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden – Admin only" }, { status: 403 });
  }

  const body = await req.json();
  const {
    email,
    role,
    // Level-1: app access
    canAccessWarehouse,
    canAccessZillow,
    canAccessAccounting,
    canAccessForeclosure,
    // Level-2: foreclosure permissions
    foreclosureRole,
    foreclosureAllowedColumns,
    foreclosureCanDownload,
    foreclosureCanChangeColumnVisibility,
  } = body;

  if (!email || !role) {
    return NextResponse.json(
      { error: "Email and role are required" },
      { status: 400 }
    );
  }

  // Validate role value
  if (!Object.values(UserRole).includes(role as UserRole)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return NextResponse.json(
      { error: "A user with this email already exists" },
      { status: 400 }
    );
  }

  const existingInvite = await prisma.inviteToken.findFirst({
    where: { email, usedAt: null, expiresAt: { gt: new Date() } },
  });
  if (existingInvite) {
    return NextResponse.json(
      { error: "An active invitation already exists for this email" },
      { status: 400 }
    );
  }

  // Generate token and prepare invite data
  const token = generateInviteToken();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  // ADMIN gets full access to everything automatically
  const isAdmin = role === "ADMIN";

  // Prepare invite data (but don't save to DB yet)
  const inviteData = {
    email,
    token,
    role: role as UserRole,
    expiresAt,
    createdById: currentUser.id,
    // Level-1: ADMIN always gets all apps
    canAccessWarehouse: isAdmin || !!canAccessWarehouse,
    canAccessZillow: isAdmin || !!canAccessZillow,
    canAccessAccounting: isAdmin || !!canAccessAccounting,
    canAccessForeclosure: isAdmin || !!canAccessForeclosure,
    // Level-2 foreclosure: ADMIN always gets full foreclosure access
    foreclosureRole: isAdmin ? ForeclosureRole.ADMIN : ((foreclosureRole as ForeclosureRole) ?? ForeclosureRole.STAFF),
    foreclosureAllowedColumns: foreclosureAllowedColumns ?? [],
    foreclosureCanDownload: isAdmin || !!foreclosureCanDownload,
    foreclosureCanChangeColumnVisibility: isAdmin || !!foreclosureCanChangeColumnVisibility,
  };

  try {
    // Step 1: Send email FIRST (before creating DB record)
    const inviterName = currentUser.name || "Admin";
    const templateParams = {
      recipientEmail: email,
      inviterName,
      inviteToken: token,
      role,
    };

    await transporter.sendMail({
      from: `"${process.env.GMAIL_FROM_NAME || "ACE Homes"}" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: "You're invited to join ACE Homes",
      html: generateInviteEmailHTML(templateParams),
      text: generateInviteEmailText(templateParams),
    });

    // Step 2: Only create invite token in DB AFTER email succeeds
    await prisma.inviteToken.create({
      data: inviteData,
    });

    console.log(`✅ Invite email sent to ${email} and invite token created`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("❌ Failed to send invite email:", error);
    
    // Email failed — no invite token created in DB
    // Check if it was an email error or DB error
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    
    // If email failed, we never created the DB record, so we're good
    // If DB creation failed after email succeeded, log it but don't expose internal details
    if (errorMessage.includes("sendMail") || errorMessage.includes("SMTP") || errorMessage.includes("email")) {
      return NextResponse.json(
        { error: "Failed to send invitation email. No invite was created." },
        { status: 500 }
      );
    }
    
    // DB error after email succeeded (rare edge case)
    return NextResponse.json(
      { error: "Email sent but failed to save invite. Please try again." },
      { status: 500 }
    );
  }
}
