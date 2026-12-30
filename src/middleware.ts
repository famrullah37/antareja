import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";
import { bolehAksesAdmin, STAFF_HOME } from "@/lib/aksesAdmin";

// Sengaja tidak memakai withAuth: redirect bawaannya menambah
// ?callbackUrl=<halaman asal> ke URL login, padahal halaman login menentukan
// tujuan dari role (bukan callbackUrl) — hasilnya URL login panjang & bersarang.
export default async function middleware(req: NextRequest) {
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
  matcher: ["/admin/:path*", "/dashboard/:path*"],
};
