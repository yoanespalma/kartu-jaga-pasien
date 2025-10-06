import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

// GET semua kartu
export async function GET() {
  try {
    const cards = await prisma.card.findMany({
      orderBy: { code: "asc" },
    });
    return NextResponse.json(cards);
  } catch (err) {
    console.error("Error GET /cards:", err);
    return NextResponse.json([], { status: 200 });
  }
}

// POST tambah kartu baru
export async function POST(req: Request) {
  try {
    const body = await req.json();

    const newCard = await prisma.card.create({
      data: { code: body.code }, // status default = "Tersedia"
    });

    return NextResponse.json(newCard);
  } catch (err: unknown) {
    console.error("Error POST /cards:", err);

    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      // Prisma duplicate key error
      return NextResponse.json(
        { error: "Kode kartu sudah ada" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Gagal tambah kartu" },
      { status: 500 }
    );
  }
}
