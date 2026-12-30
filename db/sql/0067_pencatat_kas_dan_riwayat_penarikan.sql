-- Kas: siapa yang mencatat & kapan sebenarnya diinput. createdAt berisi tanggal
-- transaksi yang bisa dipilih pengguna. Baris lama dibiarkan NULL (tidak diketahui),
-- karena itu DEFAULT dipasang terpisah setelah kolomnya dibuat. Idempotent.
ALTER TABLE "KasTransaksi" ADD COLUMN IF NOT EXISTS "dicatatAt" TIMESTAMP(3);
ALTER TABLE "KasTransaksi" ALTER COLUMN "dicatatAt" SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "KasTransaksi" ADD COLUMN IF NOT EXISTS "dibuatOlehId" TEXT;
ALTER TABLE "KasTransaksi" ADD COLUMN IF NOT EXISTS "dibuatOleh" TEXT;
-- Riwayat pencairan fotografer tetap ada walau akunnya dihapus.
ALTER TABLE "PenarikanFotografer" ADD COLUMN IF NOT EXISTS "namaFotografer" TEXT NOT NULL DEFAULT '';
UPDATE "PenarikanFotografer" AS p SET "namaFotografer" = u."nama" FROM "User" AS u WHERE p."fotograferId" = u."id" AND p."namaFotografer" = '';
ALTER TABLE "PenarikanFotografer" DROP CONSTRAINT IF EXISTS "PenarikanFotografer_fotograferId_fkey";
