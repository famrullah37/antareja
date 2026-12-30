import prisma from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export const LOG_PER_HALAMAN = 100;

export type FilterLog = { q: string; aksi: string; role: string; dari: string; sampai: string };

const TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
// Batas hari dalam WIB; tanggal yang tidak masuk akal diabaikan.
function waktuWib(tanggal: string, jam: string) {
  if (!TANGGAL.test(tanggal)) return undefined;
  const d = new Date(`${tanggal}T${jam}+07:00`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

// Disaring di database, bukan di browser: kejadian penting tetap bisa dicari walau
// sudah tertimbun ribuan log login.
export async function getActivityLogs(filter: FilterLog, halaman: number) {
  const { q, aksi, role } = filter;
  const mirip = { contains: q, mode: "insensitive" as const };
  const where: Prisma.ActivityLogWhereInput = {
    ...(aksi ? { aksi } : {}),
    ...(role ? { userRole: role } : {}),
    createdAt: { gte: waktuWib(filter.dari, "00:00:00.000"), lte: waktuWib(filter.sampai, "23:59:59.999") },
    ...(q ? { OR: [{ userNama: mirip }, { detail: mirip }, { aksi: { contains: q.replace(/ /g, "_"), mode: "insensitive" } }] } : {}),
  };
  const [total, daftarAksi, daftarRole] = await Promise.all([
    prisma.activityLog.count({ where }),
    prisma.activityLog.findMany({ distinct: ["aksi"], select: { aksi: true }, orderBy: { aksi: "asc" } }),
    prisma.activityLog.findMany({ distinct: ["userRole"], select: { userRole: true }, orderBy: { userRole: "asc" } }),
  ]);
  const jumlahHalaman = Math.max(1, Math.ceil(total / LOG_PER_HALAMAN));
  const hal = Math.min(Math.max(1, halaman), jumlahHalaman);
  const logs = await prisma.activityLog.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (hal - 1) * LOG_PER_HALAMAN,
    take: LOG_PER_HALAMAN,
  });
  return {
    logs,
    total,
    halaman: hal,
    jumlahHalaman,
    daftarAksi: daftarAksi.map((a) => a.aksi),
    daftarRole: daftarRole.map((r) => r.userRole),
  };
}
