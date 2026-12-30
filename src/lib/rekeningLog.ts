import "server-only";
import { catatLog } from "@/lib/activityLog";
import { notifRekeningBerubah } from "@/lib/emailPembayaran";
import { getServerSession } from "@/lib/next-auth";

type Rekening = {
  bankNama?: string | null;
  bankNoRek?: string | null;
  bankAtasNama?: string | null;
  qrisUrl?: string | null;
};

const LABEL: Record<keyof Rekening, string> = {
  bankNama: "Bank",
  bankNoRek: "No. rekening",
  bankAtasNama: "Atas nama",
  qrisUrl: "Gambar QRIS",
};

// Rekening/QRIS tujuan pembayaran berubah → wajib meninggalkan jejak: nilai lama
// & baru di Log Aktivitas, plus email ke semua Admin, Bendahara & alamat panitia.
// Tanpa ini QRIS bisa diganti sebentar lalu dikembalikan tanpa ada yang tahu.
// Kolom yang tidak ikut di `baru` (undefined) berarti tidak diubah. Dipanggil
// SETELAH simpan berhasil; kegagalannya tidak membatalkan simpan.
export async function catatPerubahanRekening(
  jenis: string,
  pathAdmin: string,
  lama: Rekening | null,
  baru: Rekening
) {
  try {
    const perubahan = (Object.keys(LABEL) as (keyof Rekening)[])
      .filter((k) => baru[k] !== undefined && (baru[k] ?? "") !== (lama?.[k] ?? ""))
      .map((k) => ({ label: LABEL[k], lama: lama?.[k] || "-", baru: baru[k] || "-" }));
    if (perubahan.length === 0) return;

    await catatLog(
      "UBAH_REKENING",
      `${jenis} — ${perubahan.map((p) => `${p.label}: ${p.lama} → ${p.baru}`).join(" · ")}`
    );
    const user = (await getServerSession())?.user;
    notifRekeningBerubah({ jenis, pathAdmin, oleh: `${user?.nama ?? "-"} (${user?.role ?? "-"})`, perubahan });
  } catch (e) {
    console.error("catatPerubahanRekening error:", e);
  }
}
