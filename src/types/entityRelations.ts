import { Prisma } from "@prisma/client";

export type TimWithRelations = Prisma.TimGetPayload<{
  include: {
    anggotas: true;
    pembayaran: true;
    penilaian: true;
  };
}>;

export type TimWithPembayaran = Prisma.TimGetPayload<{
  include: {
    pembayaran: true;
  };
}>;

export type TimPembayaranRingkas = Prisma.TimGetPayload<{
  select: {
    id: true;
    nama_tim: true;
    asal_sekolah: true;
    jenjang: true;
    confirmed: true;
    pembayaran: { select: { isDP: true; pelunasanBukti: true; kodeUnik: true; totalBayar: true } };
  };
}>;

export type PenilaianWithRelations = Prisma.PenilaianGetPayload<{
  include: { user: { select: { nama: true; email: true } }; tim: true };
}>;

export type AnggotaWithRelations = Prisma.AnggotaGetPayload<{
  include: { Tim: true };
}>;
