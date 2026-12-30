// Batas pesanan online yang masih menunggu diproses per pembeli. Pesanan seperti itu
// menahan stok, jadi tanpa batas satu orang bisa membuat barang tampak habis.
export const MAKS_PESANAN_MENUNGGU = 3;
export const PESAN_TERLALU_BANYAK_MENUNGGU = `Masih ada ${MAKS_PESANAN_MENUNGGU} pesanan Anda yang menunggu diproses. Tunggu panitia memprosesnya dulu, atau hubungi panitia`;

// Filter Prisma: pesanan dengan email ATAU no. HP yang sama dianggap satu pembeli.
export function samaPemesan(email: string, noHp: string) {
  return [{ email: { equals: email.trim(), mode: "insensitive" as const } }, { noHp: noHp.trim() }];
}
