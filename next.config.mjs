import { readFileSync } from "node:fs";

const { version: versiPaket } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

// Versi naik otomatis tiap deploy: MAYOR.MINOR dari package.json + jumlah commit
// sebagai angka terakhir (mis. v1.0.227). GIT_COUNT dikirim sebagai build-arg
// oleh deploy.sh / GitHub Actions (folder .git tidak ikut ke Docker build).
// Tanpa GIT_COUNT (build lokal) dipakai versi package.json apa adanya.
const [mayor = "1", minor = "0"] = versiPaket.split(".");
const jumlahCommit = (process.env.GIT_COUNT || "").trim();
const version = /^\d+$/.test(jumlahCommit) ? `${mayor}.${minor}.${jumlahCommit}` : versiPaket;

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  // Dimuat langsung dari node_modules: font standarnya dibaca dari folder paketnya sendiri.
  serverExternalPackages: ["pdfkit"],
  // Versi aplikasi yang tampil di sidebar admin (lihat src/lib/versiAplikasi.ts).
  // GIT_SHA dikirim sebagai build-arg dari deploy.sh / GitHub Actions, karena
  // folder .git tidak ikut masuk ke Docker build (.dockerignore).
  env: {
    NEXT_PUBLIC_APP_VERSION: version,
    NEXT_PUBLIC_APP_COMMIT: (process.env.GIT_SHA || "dev").slice(0, 7),
    NEXT_PUBLIC_APP_BUILD_TIME: new Date().toISOString(),
  },
  experimental: {
    serverActions: {
      // 20mb: cukup untuk sertifikat scan (maks 15MB/file di validateUploadFile)
      // dan beberapa foto kamera event sekaligus. Ini batas TOTAL body request
      // (semua file dalam satu submit digabung) — upload sertifikat/galeri
      // banyak file besar sekaligus tetap bisa kena limit ini meski tiap file
      // di bawah cap masing-masing.
      bodySizeLimit: "20mb",
    },
    // Halaman yang lewat src/proxy.ts (/admin, /dashboard) punya batas body sendiri,
    // bawaannya 10mb dan sisanya DIPOTONG. Harus di atas bodySizeLimit supaya upload
    // besar tetap utuh dan yang terlalu besar ditolak dengan pesan yang jelas.
    proxyClientMaxBodySize: "22mb",
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        port: "",
        pathname: "/**",
      },
    ],
  },
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
  // Halaman privat tidak boleh masuk indeks mesin pencari (berlapis dengan robots.txt: robots.txt cuma
  // meminta crawler tidak merayap, header ini melarang mengindeks walau URL-nya ditemukan dari tempat lain).
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    // Header keamanan dasar untuk semua halaman: cegah situs dimuat di iframe
    // situs lain (clickjacking), cegah browser menebak tipe file, batasi
    // Referer ke situs lain, dan paksa HTTPS (Traefik sudah melayani TLS).
    const security = [
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
      // microphone=(self): rekam Masukan Suara juri (penilaian-baru/input). Dulu
      // microphone=() memblokir mikrofon di seluruh situs — browser langsung
      // menolak tanpa menampilkan pop-up izin.
      { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
    ];
    return [
      { source: "/:path*", headers: security },
      ...[
        "/admin/:path*",
        "/dashboard/:path*",
        "/form",
        "/confirmation",
        "/auth/login",
        "/auth/verify",
        "/galeri/download/:path*",
        "/tiket/pesanan/:path*",
      ].map((source) => ({ source, headers: noindex })),
    ];
  },
};

export default nextConfig;
