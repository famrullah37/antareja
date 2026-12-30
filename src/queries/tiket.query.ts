import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export async function findTikets(where?: Prisma.TiketWhereInput) {
  return prisma.tiket.findMany({ where });
}

export async function createTiket(data: Prisma.TiketCreateInput) {
  return prisma.tiket.create({ data });
}

export async function updateTiket(
  where: Prisma.TiketWhereUniqueInput,
  data: Prisma.TiketUpdateInput
) {
  return prisma.tiket.update({ where, data });
}

export async function deleteTiket(where: Prisma.TiketWhereUniqueInput) {
  return prisma.tiket.delete({ where });
}

export async function findTransaksiTikets(
  where?: Prisma.TransaksiTiketWhereInput
) {
  return prisma.transaksiTiket.findMany({
    where,
    include: { tiket: true, user: { select: { nama: true, email: true } }, qrTikets: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function findTransaksiTiket(
  where: Prisma.TransaksiTiketWhereUniqueInput
) {
  return prisma.transaksiTiket.findUnique({
    where,
    include: { tiket: true, qrTikets: true },
  });
}

export async function updateTransaksiTiket(
  where: Prisma.TransaksiTiketWhereUniqueInput,
  data: Prisma.TransaksiTiketUpdateInput
) {
  return prisma.transaksiTiket.update({ where, data });
}

export async function findKonfigTiket() {
  return prisma.konfigTiket.findUnique({ where: { id: "singleton" } });
}

export async function upsertKonfigTiket(data: {
  qrisUrl?: string;
  qrisPayload?: string | null;
  bankNama?: string;
  bankNoRek?: string;
  bankAtasNama?: string;
}) {
  return prisma.konfigTiket.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ...data },
    update: data,
  });
}

export async function incrementCounterUrutTiket() {
  return prisma.konfigTiket.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", counterUrutTiket: 1 },
    update: { counterUrutTiket: { increment: 1 } },
  });
}

export async function incrementCounterUrutFoto() {
  return prisma.konfigTiket.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", counterUrutFoto: 1 },
    update: { counterUrutFoto: { increment: 1 } },
  });
}
