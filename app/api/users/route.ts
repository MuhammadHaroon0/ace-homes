// app/api/users/route.ts
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { prisma } from "@/lib/prisma";
import { UserRole, ForeclosureRole } from "@prisma/client";

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const dbUser = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (dbUser?.role !== "ADMIN") return null;
  return dbUser;
}

// ─── GET: list all users ──────────────────────────────────────────────────────
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      // Level-1
      canAccessWarehouse: true,
      canAccessZillow: true,
      canAccessAccounting: true,
      canAccessForeclosure: true,
      // Level-2 foreclosure
      foreclosureRole: true,
      foreclosureAllowedColumns: true,
      foreclosureCanDownload: true,
      foreclosureCanChangeColumnVisibility: true,
    },
  });

  return NextResponse.json(users);
}

// ─── PATCH: update a user's permissions ──────────────────────────────────────
export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const {
    id,
    role,
    canAccessWarehouse,
    canAccessZillow,
    canAccessAccounting,
    canAccessForeclosure,
    foreclosureRole,
    foreclosureAllowedColumns,
    foreclosureCanDownload,
    foreclosureCanChangeColumnVisibility,
  } = body;

  if (!id) {
    return NextResponse.json({ error: "User ID required" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  // Prevent demoting the only admin
  if (target.role === "ADMIN" && role && role !== "ADMIN") {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) {
      return NextResponse.json(
        { error: "Cannot remove the last admin" },
        { status: 400 }
      );
    }
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(role !== undefined && { role: role as UserRole }),
      ...(canAccessWarehouse !== undefined && { canAccessWarehouse }),
      ...(canAccessZillow !== undefined && { canAccessZillow }),
      ...(canAccessAccounting !== undefined && { canAccessAccounting }),
      ...(canAccessForeclosure !== undefined && { canAccessForeclosure }),
      ...(foreclosureRole !== undefined && {
        foreclosureRole: foreclosureRole as ForeclosureRole,
      }),
      ...(foreclosureAllowedColumns !== undefined && { foreclosureAllowedColumns }),
      ...(foreclosureCanDownload !== undefined && { foreclosureCanDownload }),
      ...(foreclosureCanChangeColumnVisibility !== undefined && {
        foreclosureCanChangeColumnVisibility,
      }),
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      canAccessWarehouse: true,
      canAccessZillow: true,
      canAccessAccounting: true,
      canAccessForeclosure: true,
      foreclosureRole: true,
      foreclosureAllowedColumns: true,
      foreclosureCanDownload: true,
      foreclosureCanChangeColumnVisibility: true,
    },
  });

  // All apps share the same database — changes are immediately visible
  // to the foreclosure app with no extra sync needed.

  return NextResponse.json(updated);
}

// ─── DELETE: remove a user ────────────────────────────────────────────────────
export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  if (!id) {
    return NextResponse.json({ error: "User ID required" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  if (target.role === "ADMIN") {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) {
      return NextResponse.json(
        { error: "Cannot delete the last admin" },
        { status: 400 }
      );
    }
  }

  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
