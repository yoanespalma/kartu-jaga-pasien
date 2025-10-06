import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const body = await req.json();
    const { id } = await params;

    const trx = await prisma.transaction.update({
      where: { id },
      data: {
        status: "Dikembalikan",
        tglKembali: body.tglKembali ? new Date(body.tglKembali) : new Date(),
        jamKembali: body.jamKembali ?? new Date().toTimeString().slice(0, 5),
      },
      include: { kartu: true },
    });

    await prisma.card.update({
      where: { id: trx.kartuId },
      data: { status: "Tersedia" },
    });
    return NextResponse.json(trx, { status: 200 });
  } catch (err) {
    console.error("PATCH /api/transactions error:", err);
    return new NextResponse("Gagal update transaksi", { status: 500 });
  }
}
