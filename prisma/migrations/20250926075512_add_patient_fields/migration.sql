/*
  Warnings:

  - Added the required column `namaPasien` to the `Transaction` table without a default value. This is not possible if the table is not empty.
  - Added the required column `noRM` to the `Transaction` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."Transaction" ADD COLUMN     "namaPasien" TEXT NOT NULL,
ADD COLUMN     "noRM" TEXT NOT NULL;
