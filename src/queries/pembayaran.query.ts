import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export async function createTim(data: Prisma.TimCreateInput) {
  const createdTim = await prisma.tim.create({ data });
  return createdTim;
}

export async function findTims(where?: Prisma.TimWhereInput) {
  const tims = await prisma.tim.findMany({
    include: { anggotas: true, pembayaran: true },
    where,
  });
  return tims;
}

// Daftar halaman Pembayaran (Bendahara): hanya kolom yang ditampilkan. Data
// anggota (NISN, tanggal lahir, no. HP siswa) sengaja tidak ikut.
export async function findTimsPembayaran() {
  return prisma.tim.findMany({
    select: {
      id: true,
      nama_tim: true,
      asal_sekolah: true,
      jenjang: true,
      confirmed: true,
      pembayaran: { select: { isDP: true, pelunasanBukti: true, kodeUnik: true, totalBayar: true } },
    },
  });
}

export async function findTim(
  where: Prisma.TimWhereUniqueInput,
  include?: Prisma.TimInclude
) {
  const tim = await prisma.tim.findUnique({ where, include });
  return tim;
}

export async function updatePembayaran(
  where: Prisma.PembayaranWhereUniqueInput,
  data: Prisma.PembayaranUncheckedUpdateInput
) {
  const updatedPembayaran = prisma.pembayaran.update({ where, data });
  return updatedPembayaran;
}

export async function deleteTim(where: Prisma.TimWhereUniqueInput) {
  const deletedTim = await prisma.tim.delete({ where });
  return deletedTim;
}
