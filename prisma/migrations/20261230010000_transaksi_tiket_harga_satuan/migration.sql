-- Lihat db/sql/0065_transaksi_tiket_harga_satuan.sql — itu yang benar-benar dijalankan lewat
-- scripts/migrate-sql.mjs. File ini cuma cerminan.
ALTER TABLE "TransaksiTiket" ADD COLUMN "hargaSatuan" INTEGER;
UPDATE "TransaksiTiket" AS tr SET "hargaSatuan" = t."harga" FROM "Tiket" AS t WHERE tr."tiketId" = t."id" AND tr."hargaSatuan" IS NULL;
