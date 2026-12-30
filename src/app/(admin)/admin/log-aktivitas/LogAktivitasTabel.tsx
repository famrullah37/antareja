import Link from "next/link";
import type { FilterLog } from "@/queries/activityLog.query";

type LogItem = {
  id: string;
  userNama: string;
  userRole: string;
  aksi: string;
  detail: string | null;
  createdAt: Date;
};

function formatWaktu(d: Date) {
  return new Date(d).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
}

const aksiBadge: Record<string, string> = {
  LOGIN: "bg-neutral-100 text-neutral-600",
  LOGIN_GAGAL: "bg-red-100 text-red-700",
  VERIFIKASI_TIKET: "bg-green-100 text-green-700",
  VERIFIKASI_FOTO: "bg-green-100 text-green-700",
  VERIFIKASI_VOTING: "bg-green-100 text-green-700",
  KONFIRMASI_PEMBAYARAN_TIM: "bg-green-100 text-green-700",
  JUAL_TIKET_OFFLINE: "bg-blue-100 text-blue-700",
  JUAL_PRODUK_POS: "bg-blue-100 text-blue-700",
  UBAH_STOK_POS: "bg-amber-100 text-amber-700",
  BATAL_PRODUK_POS: "bg-red-100 text-red-700",
  HAPUS_PRODUK_POS: "bg-red-100 text-red-700",
  UBAH_BUNDLING_TIKET: "bg-amber-100 text-amber-700",
  UBAH_HARGA_TIKET: "bg-amber-100 text-amber-700",
  TOLAK_TIKET: "bg-red-100 text-red-700",
  TOLAK_FOTO: "bg-red-100 text-red-700",
  TOLAK_VOTING: "bg-red-100 text-red-700",
  BATAL_KONFIRMASI_PEMBAYARAN_TIM: "bg-red-100 text-red-700",
  PRESENSI_DP_CENTANG_SEMUA: "bg-green-100 text-green-700",
  PRESENSI_DP_RESET: "bg-amber-100 text-amber-700",
  TERBIT_KUITANSI_MANUAL: "bg-blue-100 text-blue-700",
  BATAL_KUITANSI_MANUAL: "bg-red-100 text-red-700",
  HAPUS_TIM: "bg-red-100 text-red-700",
  HAPUS_USER: "bg-red-100 text-red-700",
};

function aksiLabel(aksi: string) {
  return aksi.replace(/_/g, " ");
}

function tautan(filter: FilterLog, hal: number) {
  const p = new URLSearchParams(Object.entries(filter).filter(([, v]) => v));
  if (hal > 1) p.set("hal", String(hal));
  return `/admin/log-aktivitas?${p}`;
}

const inputCls =
  "border border-neutral-300 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-400";

export default function LogAktivitasTabel({
  logs,
  total,
  halaman,
  jumlahHalaman,
  daftarAksi,
  daftarRole,
  filter,
}: {
  logs: LogItem[];
  total: number;
  halaman: number;
  jumlahHalaman: number;
  daftarAksi: string[];
  daftarRole: string[];
  filter: FilterLog;
}) {
  return (
    <div className="flex flex-col gap-4">
      {/* key: isian ikut diperbarui saat filter berubah lewat tautan. */}
      <form key={JSON.stringify(filter)} method="get" action="/admin/log-aktivitas" className="flex flex-wrap items-end gap-3">
        <input name="q" defaultValue={filter.q} placeholder="Cari nama, aksi, atau detail..." aria-label="Cari" className={`${inputCls} w-full sm:w-64`} />
        <select name="aksi" defaultValue={filter.aksi} aria-label="Aksi" className={inputCls}>
          <option value="">Semua aksi</option>
          {daftarAksi.map((a) => (
            <option key={a} value={a}>
              {aksiLabel(a)}
            </option>
          ))}
        </select>
        <select name="role" defaultValue={filter.role} aria-label="Role" className={inputCls}>
          <option value="">Semua role</option>
          {daftarRole.map((r) => (
            <option key={r} value={r}>
              {r === "-" ? "Tidak dikenal" : aksiLabel(r)}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-gray-500">
          Dari
          <input type="date" name="dari" defaultValue={filter.dari} className={inputCls} />
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-500">
          Sampai
          <input type="date" name="sampai" defaultValue={filter.sampai} className={inputCls} />
        </label>
        <button type="submit" className="bg-primary-500 text-white rounded-xl px-4 py-2 text-sm font-semibold">
          Terapkan
        </button>
        <Link href="/admin/log-aktivitas" className="text-sm text-gray-500 hover:underline py-2">
          Reset
        </Link>
      </form>

      <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
        <span>
          {total.toLocaleString("id-ID")} log · halaman {halaman} dari {jumlahHalaman}
        </span>
        {halaman > 1 && (
          <Link href={tautan(filter, halaman - 1)} className="text-primary-600 font-semibold hover:underline">
            ← Lebih baru
          </Link>
        )}
        {halaman < jumlahHalaman && (
          <Link href={tautan(filter, halaman + 1)} className="text-primary-600 font-semibold hover:underline">
            Lebih lama →
          </Link>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-neutral-200">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-neutral-600">
            <tr>
              <th className="px-4 py-3 text-left">Waktu</th>
              <th className="px-4 py-3 text-left">User</th>
              <th className="px-4 py-3 text-left">Role</th>
              <th className="px-4 py-3 text-left">Aksi</th>
              <th className="px-4 py-3 text-left">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-gray-400">
                  Tidak ada log yang cocok.
                </td>
              </tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id} className="bg-white">
                  <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{formatWaktu(l.createdAt)}</td>
                  <td className="px-4 py-3 font-medium">{l.userNama}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-neutral-100 text-neutral-600">
                      {l.userRole}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${aksiBadge[l.aksi] ?? "bg-neutral-100 text-neutral-600"}`}
                    >
                      {aksiLabel(l.aksi)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{l.detail ?? "-"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
