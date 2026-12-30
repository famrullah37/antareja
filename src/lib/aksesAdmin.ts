// Halaman admin yang boleh dibuka tiap role. Dipakai middleware (role dari
// cookie) dan wajibAksesHalaman (role terbaru dari database). Tanpa impor
// server supaya bisa dipakai di middleware.

// Juri hanya halaman input nilai — "/admin/penilaian-baru" (konfigurasi + ranking
// semua tim) memuat nama sekolah & nilai juri lain.
const JURI_ROUTES = ["/admin/penilaian-baru/input"];
// Petugas tiket hanya POS (bukan manajemen tiket, verifikasi pembayaran, atau scanner).
const TIKET_ROUTES = ["/admin/tiket/pos", "/admin/pos-produk/kasir"];
const BENDAHARA_ROUTES = ["/admin/kas", "/admin/kuitansi","/admin/pembayaran", "/admin/voucher", "/admin/voting", "/admin/merchandise", "/admin/pos-produk", "/admin/tiket", "/admin/makanan", "/admin/galeri/transaksi", "/admin/galeri/bagi-hasil"];
const FOTOGRAFER_ROUTES = ["/admin/galeri"];
const SIE_HUMAS_ROUTES = ["/admin/sponsor", "/admin/berita"];
const SIE_LOMBA_ROUTES = [
  "/admin/tim",
  "/admin/presensi-dp",
  "/admin/juri",
  "/admin/penilaian-baru",
  "/admin/penghargaan",
  "/admin/sertifikat",
  "/admin/pengumuman",
  "/admin/saran",
];
// Pelaksanaan acara: jadwal uji coba, akomodasi & ruangan. Sengaja tanpa
// tim/juri/penilaian — data anggota & nilai bukan urusan Sie Acara.
const SIE_ACARA_ROUTES = ["/admin/uji-coba", "/admin/menginap", "/admin/basecamp", "/admin/pengumuman", "/admin/makanan", "/admin/saran"];

const STAFF_ROUTES: Record<string, string[]> = {
  JURI: JURI_ROUTES,
  TIKET: TIKET_ROUTES,
  BENDAHARA: BENDAHARA_ROUTES,
  FOTOGRAFER: FOTOGRAFER_ROUTES,
  SIE_LOMBA: SIE_LOMBA_ROUTES,
  SIE_HUMAS: SIE_HUMAS_ROUTES,
  SIE_ACARA: SIE_ACARA_ROUTES,
};

// Halaman awal staf = route pertama yang boleh dia buka. "/admin" (dashboard)
// khusus ADMIN, jadi staf yang membuka "/admin" atau "/dashboard" diarahkan ke
// sini, bukan ditendang ke landing page.
export const STAFF_HOME: Record<string, string> = {
  JURI: "/admin/penilaian-baru/input",
  TIKET: "/admin/tiket/pos",
  BENDAHARA: "/admin/pembayaran",
  FOTOGRAFER: "/admin/galeri",
  SIE_LOMBA: "/admin/tim",
  SIE_HUMAS: "/admin/sponsor",
  SIE_ACARA: "/admin/menginap",
};

// Cocokkan per segmen: "/admin/tim" boleh "/admin/tim/123", tapi bukan route
// lain yang kebetulan berawalan sama (mis. "/admin/timeline").
export function bolehAksesAdmin(role: string | undefined, pathname: string) {
  if (!role) return false;
  if (role === "ADMIN") return true;
  return !!STAFF_ROUTES[role]?.some((r) => pathname === r || pathname.startsWith(r + "/"));
}
