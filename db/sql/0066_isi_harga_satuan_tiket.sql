-- Isi harga transaksi tiket yang masuk setelah 0065 tetapi sebelum aplikasi
-- mulai menyimpan hargaSatuan. Idempotent.
UPDATE "TransaksiTiket" AS tr SET "hargaSatuan" = t."harga" FROM "Tiket" AS t WHERE tr."tiketId" = t."id" AND tr."hargaSatuan" IS NULL;
