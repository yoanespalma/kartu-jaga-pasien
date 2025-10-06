import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET semua transaksi
export async function GET() {
  try {
    const trx = await prisma.transaction.findMany({
      include: { kartu: true }, // relasi ke Card
      orderBy: { tglPinjam: "desc" },
    });
    return NextResponse.json(trx);
  } catch (err) {
    console.error("Error GET /transactions:", err);
    return NextResponse.json([], { status: 200 });
  }
}

// POST buat transaksi baru
export async function POST(req: Request) {
  try {
    const body = await req.json();

    // cari kartu berdasarkan code
    const card = await prisma.card.findUnique({
      where: { code: body.kartu }, // frontend kirim "KJ-001"
    });

    if (!card) {
      return new NextResponse("Kartu tidak ditemukan", { status: 404 });
    }

    if (!body.ruangan || typeof body.ruangan !== "string") {
      return new NextResponse("Nama ruangan wajib diisi", { status: 400 });
    }

    const trx = await prisma.transaction.create({
      data: {
        nama: body.nama,
        nik: body.nik,
        telepon: body.telepon,
        alamat: body.alamat,
        tglPinjam: new Date(body.tglPinjam), // convert string -> DateTime
        jamPinjam: body.jamPinjam,
        status: body.status ?? "Dipinjam",
        kartuId: card.id, // simpan foreign key
        noRM: body.noRM,
        namaPasien: body.namaPasien,
        ruangan: body.ruangan,
      },
      include: { kartu: true }, // biar bisa langsung return detail kartu
    });

    await prisma.card.update({
      where: { id: card.id },
      data: { status: "Dipinjam" },
    });
    return NextResponse.json(trx, { status: 201 });
  } catch (err) {
    console.error("POST /api/transactions error:", err);
    return new NextResponse("Gagal simpan transaksi", { status: 500 });
  }
}
