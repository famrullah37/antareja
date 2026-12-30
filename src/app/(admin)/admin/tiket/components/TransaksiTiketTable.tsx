"use client";

import { rejectTiket, unduhKuitansiTiket, verifikasiTiket } from "@/actions/Tiket";
import UnduhKuitansiButton from "../../components/UnduhKuitansiButton";
import { toast } from "sonner";
import { kodeTiketPendek, totalBayarTiket } from "@/lib/tiket";

type TransaksiWithRelations = {
  id: string;
  nama: string;
  email: string;
  noHp: string;
  jumlah: number;
  status: string;
  bukti: string | null;
  jenisJual: string;
  metodePembayaran: string;
  kodeUnik: string | null;
  catatanAdmin: string | null;
  bundleJumlah: number;
  bundleHarga: number;
  bundleIsi: string | null;
  diambilAt: Date | null;
  createdAt: Date;
  hargaSatuan: number | null;
  tiket: { jenis: string; harga: number };
  qrTikets: { token: string; statusScan: boolean; waktuScan: Date | null; bundle: boolean }[];
};

function buildWAMessage(tr: TransaksiWithRelations) {
  const tokens = tr.qrTikets
    .map((q, i) => `${i + 1}. *${kodeTiketPendek(q.token)}*${q.bundle ? ` (+ ${tr.bundleIsi})` : ""}`)
    .join("\n");
  const msg = [
    `✅ *Tiket LPKBB Antareja 2026 Terverifikasi!*`,
    ``,
    `Halo *${tr.nama}*,`,
    `Tiket *${tr.tiket.jenis}* (${tr.jumlah} tiket) sudah diverifikasi.`,
    ...(tr.bundleJumlah > 0 ? [`Termasuk bundling *${tr.bundleIsi}* × ${tr.bundleJumlah}.`] : []),
    ``,
    `*Kode tiket:*`,
    tokens || "(belum ada kode)",
    ``,
    `Tunjukkan kode ini atau QR di email ke petugas pintu masuk.`,
    `— LPKBB Antareja 2026, SMK Telkom Malang`,
  ].join("\n");
  const no = tr.noHp.replace(/^0/, "62").replace(/\D/g, "");
  return `https://wa.me/${no}?text=${encodeURIComponent(msg)}`;
}

const statusBadge: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  VERIFIED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
};

function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(n);
}

// Metode bayar: QRIS & Transfer (online), Tunai/QRIS di POS (jenisJual OFFLINE).
const METODE_BADGE: Record<string, { label: string; cls: string }> = {
  QRIS: { label: "QRIS", cls: "bg-purple-100 text-purple-700" },
  TRANSFER: { label: "Transfer", cls: "bg-blue-100 text-blue-700" },
  CASH: { label: "Tunai", cls: "bg-orange-100 text-orange-700" },
};

export default function TransaksiTiketTable({
  transaksis,
}: {
  transaksis: TransaksiWithRelations[];
}) {
  async function handleVerifikasi(id: string) {
    const toastId = toast.loading("Memverifikasi...");
    const result = await verifikasiTiket(id);
    if (result.success) toast.success("Tiket diverifikasi!", { id: toastId });
    else toast.error(result.message ?? "Gagal verifikasi", { id: toastId });
  }

  async function handleReject(id: string) {
    const toastId = toast.loading("Menolak...");
    const result = await rejectTiket(id);
    if (result.success) toast.success("Tiket ditolak", { id: toastId });
    else toast.error(result.message ?? "Gagal", { id: toastId });
  }

  if (!transaksis.length)
    return <p className="text-gray-400 text-sm">Belum ada transaksi.</p>;

  return (
    <div className="overflow-x-auto rounded-xl border border-neutral-200">
      <table className="w-full text-sm">
        <thead className="bg-neutral-50 text-neutral-600">
          <tr>
            <th className="px-4 py-3 text-left">Nama</th>
            <th className="px-4 py-3 text-left">Jenis</th>
            <th className="px-4 py-3 text-left">Jml</th>
            <th className="px-4 py-3 text-left">Total</th>
            <th className="px-4 py-3 text-left">Kode</th>
            <th className="px-4 py-3 text-left">Status</th>
            <th className="px-4 py-3 text-left">Metode/Bukti</th>
            <th className="px-4 py-3 text-left">QR Scan</th>
            <th className="px-4 py-3 text-left">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {transaksis.map((tr) => {
            const scanned = tr.qrTikets.filter((q) => q.statusScan).length;
            return (
              <tr key={tr.id} className="bg-white">
                <td className="px-4 py-3">
                  <div className="font-medium">{tr.nama}</div>
                  <div className="text-gray-400 text-xs">{tr.email}</div>
                </td>
                <td className="px-4 py-3">
                  {tr.tiket.jenis}
                  {tr.bundleJumlah > 0 && (
                    <div className="text-xs text-amber-600">
                      + {tr.bundleIsi} × {tr.bundleJumlah}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">{tr.jumlah}</td>
                <td className="px-4 py-3">
                  {formatRupiah(totalBayarTiket(tr))}
                  {tr.kodeUnik && (
                    <div className="text-xs text-gray-400">incl. kode +{tr.kodeUnik}</div>
                  )}
                </td>
                <td className="px-4 py-3">
                  {tr.kodeUnik ? (
                    <span className="font-mono font-bold text-primary-600 tracking-widest">{tr.kodeUnik}</span>
                  ) : (
                    <span className="text-gray-300 text-xs">-</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${statusBadge[tr.status] ?? ""}`}
                  >
                    {tr.status}
                  </span>
                  {tr.diambilAt && (
                    <div className="mt-1 text-xs font-semibold text-green-700 whitespace-nowrap">✓ Diambil</div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col items-start gap-1">
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${
                        METODE_BADGE[tr.metodePembayaran]?.cls ?? "bg-neutral-100 text-neutral-600"
                      }`}
                    >
                      {METODE_BADGE[tr.metodePembayaran]?.label ?? tr.metodePembayaran}
                      {tr.jenisJual === "OFFLINE" && " · POS"}
                    </span>
                    {tr.bukti ? (
                      <a href={tr.bukti} target="_blank" className="text-blue-500 hover:underline text-xs">
                        Lihat bukti
                      </a>
                    ) : (
                      tr.jenisJual === "ONLINE" && <span className="text-gray-400 text-xs">tanpa bukti</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs">
                  {tr.qrTikets.length
                    ? `${scanned}/${tr.qrTikets.length} scan`
                    : "-"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1.5">
                    {tr.status === "PENDING" && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleVerifikasi(tr.id)}
                          className="bg-green-500 text-white px-3 py-1 rounded-lg text-xs hover:bg-green-600 transition-colors"
                        >
                          Verifikasi
                        </button>
                        <button
                          onClick={() => handleReject(tr.id)}
                          className="bg-red-100 text-red-600 px-3 py-1 rounded-lg text-xs hover:bg-red-200 transition-colors"
                        >
                          Tolak
                        </button>
                      </div>
                    )}
                    {tr.status === "VERIFIED" && tr.jenisJual === "ONLINE" && (
                      <UnduhKuitansiButton id={tr.id} aksi={unduhKuitansiTiket} />
                    )}
                    {tr.status === "VERIFIED" && tr.noHp && (
                      <a
                        href={buildWAMessage(tr)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-green-100 text-green-700 px-3 py-1 rounded-lg text-xs hover:bg-green-200 transition-colors text-center"
                      >
                        Kirim WA
                      </a>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
