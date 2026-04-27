// app/api/admin/printers/route.ts
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import getCurrentUser from "@/app/actions/getCurrentUser";

export async function GET() {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (currentUser.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden – Admin only" }, { status: 403 });
  }

  try {
    const printers = await prisma.printer.findMany({ orderBy: { name: "asc" } });
    const selectedPrinters = await prisma.systemConfig.findMany({
      where: { name: { startsWith: "selectedPrinter" } },
    });
    return NextResponse.json({ printers, selectedPrinters });
  } catch (error: any) {
    console.error("Error getting printers:", error?.message);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (currentUser.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden – Admin only" }, { status: 403 });
  }

  try {
    const { printerId, name } = await req.json();
    if (!name || !printerId) {
      return NextResponse.json(
        { error: "Printer name and id are required" },
        { status: 400 },
      );
    }
    const printer = await prisma.printer.create({ data: { printerId, name } });
    return NextResponse.json(printer);
  } catch (error: any) {
    console.error("Error creating printer:", error?.message);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (currentUser.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden – Admin only" }, { status: 403 });
  }

  try {
    const { id, printerId, name } = await req.json();
    if (!id || !name || !printerId) {
      return NextResponse.json(
        { error: "Printer id, name and printerId are required" },
        { status: 400 },
      );
    }
    const printer = await prisma.printer.update({
      where: { id },
      data: { printerId, name },
    });
    return NextResponse.json(printer);
  } catch (error: any) {
    console.error("Error updating printer:", error?.message);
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
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Printer ID is required" },
        { status: 400 },
      );
    }

    const printer = await prisma.printer.findUnique({ where: { id } });
    if (!printer) {
      return NextResponse.json({ error: "Printer not found" }, { status: 404 });
    }

    // Clear any system assignments that reference this printer
    await prisma.systemConfig.deleteMany({
      where: {
        name: { startsWith: "selectedPrinter" },
        value: printer.printerId,
      },
    });

    await prisma.printer.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting printer:", error?.message);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 },
    );
  }
}
