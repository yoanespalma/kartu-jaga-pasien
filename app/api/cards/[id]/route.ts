import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const key = id;

    const existing = await prisma.card.findFirst({
      where: {
        OR: [{ id: key }, { code: key }],
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Kartu tidak ditemukan" },
        { status: 404 }
      );
    }

    const updated = await prisma.card.update({
      where: { id: existing.id },
      data: { status: "Nonaktif" },
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error("Error soft delete card:", err);
    return NextResponse.json(
      { error: "Gagal menonaktifkan kartu" },
      { status: 500 }
    );
  }
}
