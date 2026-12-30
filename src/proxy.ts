import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";
import { bolehAksesAdmin, STAFF_HOME } from "@/lib/aksesAdmin";

// next.config mengizinkan res.cloudinary.com untuk SEMUA akun Cloudinary, dan nama
// akun kita baru diketahui saat server berjalan (bukan saat build). Tanpa cek ini
// siapa pun bisa menyuruh server memproses gambar dari akunnya sendiri.
function cekGambar(req: NextRequest) {
  const akun = process.env.CLOUDINARY_CLOUD_NAME;
  const url = req.nextUrl.searchParams.get("url") ?? "";
  if (!akun || !/^https?:/i.test(url)) return NextResponse.next(); // gambar lokal diperiksa Next.js sendiri
  try {
    if (new URL(url).pathname.startsWith(`/${akun}/`)) return NextResponse.next();
  } catch {}
  console.warn("Gambar dari akun Cloudinary lain ditolak:", url.slice(0, 200));
  return new NextResponse("Gambar tidak diizinkan", { status: 400 });
}

// Sengaja tidak memakai withAuth: redirect bawaannya menambah
// ?callbackUrl=<halaman asal> ke URL login, padahal halaman login menentukan
// tujuan dari role (bukan callbackUrl) — hasilnya URL login panjang & bersarang.
export default async function proxy(req: NextRequest) {
  if (req.nextUrl.pathname === "/_next/image") return cekGambar(req);

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return NextResponse.redirect(new URL("/auth/login", req.url));

  const pathname = req.nextUrl.pathname;
  const role = token.role as string;

  if (pathname.startsWith("/dashboard")) {
    if (role !== "USER") {
      return NextResponse.redirect(new URL(STAFF_HOME[role] ?? "/admin", req.url));
    }
    return NextResponse.next();
  }

  // Sistem penilaian LAMA (single-admin, tabel Penilaian) sudah diganti
  // /admin/penilaian-baru — dialihkan untuk semua role supaya pengguna tidak
  // bingung ada dua menu penilaian. Kodenya dibersihkan setelah lomba.
  if (pathname === "/admin/penilaian" || pathname.startsWith("/admin/penilaian/")) {
    const tujuan = role === "ADMIN" || role === "SIE_LOMBA" ? "/admin/penilaian-baru" : STAFF_HOME[role] ?? "/";
    return NextResponse.redirect(new URL(tujuan, req.url));
  }

  if (pathname.startsWith("/admin")) {
    if (bolehAksesAdmin(role, pathname)) return NextResponse.next();
    return NextResponse.redirect(new URL(STAFF_HOME[role] ?? "/", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/dashboard/:path*", "/_next/image"],
};
