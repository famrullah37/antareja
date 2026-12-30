-- Lihat db/sql/0066_isi_harga_satuan_tiket.sql — itu yang benar-benar dijalankan lewat
-- scripts/migrate-sql.mjs. File ini cuma cerminan.
UPDATE "TransaksiTiket" AS tr SET "hargaSatuan" = t."harga" FROM "Tiket" AS t WHERE tr."tiketId" = t."id" AND tr."hargaSatuan" IS NULL;
