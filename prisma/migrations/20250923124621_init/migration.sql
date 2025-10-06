-- CreateTable
CREATE TABLE "public"."Card" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Tersedia',

    CONSTRAINT "Card_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Transaction" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "nik" TEXT NOT NULL,
    "telepon" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "tglPinjam" TIMESTAMP(3) NOT NULL,
    "jamPinjam" TEXT NOT NULL,
    "tglKembali" TIMESTAMP(3),
    "jamKembali" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Dipinjam',
    "kartuId" TEXT NOT NULL,

    CONSTRAINT "Transaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Card_code_key" ON "public"."Card"("code");

-- AddForeignKey
ALTER TABLE "public"."Transaction" ADD CONSTRAINT "Transaction_kartuId_fkey" FOREIGN KEY ("kartuId") REFERENCES "public"."Card"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
