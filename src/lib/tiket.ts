// Batas tiket per pesanan online, supaya satu pesanan tidak menghabiskan stok.
// Tidak berlaku untuk tiket wajib tim (jumlahnya ditetapkan admin) & POS loket.
export const MAKS_TIKET_PER_PESANAN = 20;

export const MAKS_HARGA_TIKET = 10_000_000;

// Harga di layar pembeli/kasir sudah tidak sama dengan harga sekarang? Form mengirim
// harga yang ditampilkan (hargaTampil) hanya untuk dicocokkan, bukan untuk dipakai
// menghitung. Tanpa ini pembeli membayar nominal lama tapi tercatat harga baru.
export function hargaBerubah(hargaTampil: unknown, hargaSekarang: number) {
  return typeof hargaTampil === "string" && hargaTampil !== "" && Number(hargaTampil) !== hargaSekarang;
}

// Harga per tiket yang berlaku untuk transaksi ini: harga saat dibeli, bukan
// harga master sekarang (yang bisa sudah diubah panitia).
export function hargaTiketTransaksi(tr: { hargaSatuan: number | null; tiket: { harga: number } }) {
  return tr.hargaSatuan ?? tr.tiket.harga;
}

// Nominal yang benar-benar dibayar untuk satu transaksi tiket:
// harga tiket (snapshot) × jumlah + harga bundling (snapshot) × jumlah paket + kode unik.
// Tiket offline tidak punya kodeUnik, jadi otomatis 0.
export function totalBayarTiket(tr: {
  hargaSatuan: number | null;
  jumlah: number;
  kodeUnik: string | null;
  bundleJumlah: number;
  bundleHarga: number;
  tiket: { harga: number };
}) {
  return (
    hargaTiketTransaksi(tr) * tr.jumlah +
    tr.bundleHarga * tr.bundleJumlah +
    (tr.kodeUnik ? parseInt(tr.kodeUnik) : 0)
  );
}

export function punyaBundling(t: { bundleHarga: number | null; bundleIsi: string | null }) {
  return !!t.bundleHarga && t.bundleHarga > 0 && !!t.bundleIsi?.trim();
}

// Label keterangan kas/log, mis. " + Bundling 2 Air Minum × 3"
export function labelBundling(tr: { bundleJumlah: number; bundleIsi: string | null }) {
  return tr.bundleJumlah > 0 ? ` + Bundling ${tr.bundleIsi ?? ""} × ${tr.bundleJumlah}` : "";
}

// Kode tiket pendek untuk dibaca/diketik manusia (WA, email, input manual scanner):
// 8 karakter pertama token QR (UUID), mis. "00a8a3f2-…" → "00A8-A3F2". Gambar QR
// tetap berisi token lengkap; scanner menerima keduanya.
export function kodeTiketPendek(token: string) {
  const h = token.replace(/-/g, "").slice(0, 8).toUpperCase();
  return `${h.slice(0, 4)}-${h.slice(4)}`;
}

// "00A8-A3F2" / "00a8a3f2" → "00a8a3f2" (awalan token), null kalau bukan kode pendek.
export function awalanDariKodePendek(input: string) {
  const h = input.trim().replace(/[\s-]/g, "").toLowerCase();
  return /^[0-9a-f]{8}$/.test(h) ? h : null;
}

// Nama tampilan jenis tiket untuk pembeli: "Tiket <jenis>", kecuali jenisnya
// sudah diawali kata "Tiket" (mis. admin menamai "Tiket Wajib") — supaya tidak
// tampil "Tiket Tiket Wajib".
export function namaTiket(jenis: string) {
  const j = jenis.trim();
  return /^tiket\b/i.test(j) ? j : `Tiket ${j}`;
}
