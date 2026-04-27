// app/api/admin/printers/select/route.ts
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import getCurrentUser from "@/app/actions/getCurrentUser";

export async function POST(req: NextRequest) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (currentUser.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden – Admin only" }, { status: 403 });
  }

  try {
    const { printerId, assignedTo } = await req.json();
    if (!printerId || !assignedTo) {
      return NextResponse.json(
        { error: "Printer ID and assigned system are required" },
        { status: 400 },
      );
    }

    const printer = await prisma.printer.findUnique({ where: { printerId } });
    if (!printer) {
      return NextResponse.json({ error: "Printer not found" }, { status: 404 });
    }

    const configName = `selectedPrinter_${assignedTo}`;
    await prisma.systemConfig.upsert({
      where: { name: configName },
      update: { value: printerId, assignedTo },
      create: { name: configName, value: printerId, assignedTo },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error assigning printer:", error?.message);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (currentUser.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden – Admin only" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const assignedTo = searchParams.get("assignedTo");
    if (!assignedTo) {
      return NextResponse.json(
        { error: "assignedTo is required" },
        { status: 400 },
      );
    }
    const configName = `selectedPrinter_${assignedTo}`;
    await prisma.systemConfig.deleteMany({ where: { name: configName } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error unassigning printer:", error?.message);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 },
    );
  }
}
