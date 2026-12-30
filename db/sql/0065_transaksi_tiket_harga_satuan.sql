-- Harga tiket saat dibeli. Sebelumnya total selalu dihitung dari harga master
-- tiket saat ini, jadi mengubah harga ikut mengubah kas & kuitansi lama.
-- NULL = transaksi dibuat sebelum kode menyimpan harga ini (pakai harga master).
-- Transaksi yang sudah ada diisi harga master saat ini: harga aslinya memang
-- tidak pernah tersimpan. Idempotent.
ALTER TABLE "TransaksiTiket" ADD COLUMN IF NOT EXISTS "hargaSatuan" INTEGER;
UPDATE "TransaksiTiket" AS tr SET "hargaSatuan" = t."harga" FROM "Tiket" AS t WHERE tr."tiketId" = t."id" AND tr."hargaSatuan" IS NULL;
