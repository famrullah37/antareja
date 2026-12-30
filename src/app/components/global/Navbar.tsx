"use client";

import { useSession } from "next-auth/react";
import { useSignOut } from "./useSignOut";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SecondaryButton } from "./Button";
import { TertiaryLinkButton } from "./LinkButton";
import { usePathname, useRouter } from "next/navigation";
import { HamburgerIcon } from "./Icons";

interface NavOption {
  label: string;
  href: string;
}

// Pengunjung (belum login): menu lengkap ke bagian-bagian halaman utama.
const PublicNav: NavOption[] = [
  { label: "Beranda", href: "/#hero" },
  { label: "Kategori", href: "/#Kategori" },
  { label: "Alur Daftar", href: "/#video" },
  { label: "Timeline", href: "/#timeline" },
  { label: "Juri", href: "/#juri" },
  { label: "Dokumen", href: "/#dokumen" },
  { label: "Tiket", href: "/#tiket" },
  { label: "Merch", href: "/merchandise" },
  { label: "Galeri", href: "/galeri" },
  { label: "Berita", href: "/berita" },
  { label: "Vote", href: "/vote" },
];

// Setelah login: ringkas — buang pintasan promosi halaman utama (Alur Daftar, Timeline, Juri, dst.)
// yang tidak relevan lagi, tambah link ke Dashboard/Admin Panel langsung di navbar.
// "Beranda" juga dibuang — logo Antareja di kiri sudah mengarah ke beranda.
function memberNav(role?: string): NavOption[] {
  return [
    role === "USER" ? { label: "Dashboard", href: "/dashboard" } : { label: "Admin Panel", href: "/admin" },
    // Langsung ke /tiket (bukan /#tiket): bagian tiket di beranda hanya tiket
    // penonton, tiket wajib tim hanya ada di /tiket.
    { label: "Tiket", href: "/tiket" },
    { label: "Merch", href: "/merchandise" },
    { label: "Galeri", href: "/galeri" },
    { label: "Berita", href: "/berita" },
    { label: "Vote", href: "/vote" },
  ];
}

const OrgLogos = [
  { src: "/image/logo-osis.png",          alt: "OSIS SMK Telkom Malang" },
  { src: "/image/logo-paskatema.jpg",     alt: "Paskatema" },
  { src: "/image/logo-telkom-school.png", alt: "Telkom School" },
];

// Tanpa prop (halaman 404 & error, yang tidak membaca database) tombol Daftar
// tidak ditampilkan, supaya tidak muncul saat pendaftaran sudah ditutup.
export default function Navbar({ tampilkanDaftar = false }: { tampilkanDaftar?: boolean }) {
  const [isOpened, setIsOpened] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const { status, data: session } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const { signingOut, handleSignOut } = useSignOut();

  useEffect(() => {
    setIsOpened(false);
    setIsExpanded(false);
  }, [pathname]);

  const navText = "text-gray-600 hover:text-primary-500";

  const isMember = status === "authenticated";
  const navOptions = isMember ? memberNav(session?.user?.role) : PublicNav;
  const dashboardHref = session?.user?.role === "USER" ? "/dashboard" : "/admin";
  const dashboardLabel = session?.user?.role === "USER" ? "Dashboard" : "Admin Panel";

  // Menu ke halaman utuh (bukan anchor bagian halaman utama) ditandai aktif.
  const isActive = (href: string) => {
    if (href.includes("#")) return false;
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-[999]">
      <div className="w-full bg-white border-b border-gray-100 shadow-sm">
        <div className="flex items-center justify-between px-6 lg:px-[50px] py-3 lg:py-4 gap-4">

          {/* ── Kiri: Antareja logo + divider + logo organisasi ── */}
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/">
              <Image
                src="/icon-colored.svg"
                alt="Antareja"
                width={44}
                height={44}
                className="w-9 h-9 lg:w-11 lg:h-11"
              />
            </Link>

            {/* Divider */}
            <div className="w-px h-7 mx-1 bg-gray-200" />

            {/* Logo organisasi — tersembunyi otomatis jika file belum ada */}
            <div className="flex items-center gap-1.5">
              {OrgLogos.map((org) => (
                // eslint-disable-next-line @next/next/no-img-element -- logo kecil, ada fallback onError sembunyikan diri
                <img
                  key={org.alt}
                  src={org.src}
                  alt={org.alt}
                  className="w-8 h-8 lg:w-9 lg:h-9 object-contain mix-blend-multiply"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                />
              ))}
            </div>
          </div>

          {/* ── Tengah: Nav links ── */}
          {/* Selama status sesi belum diketahui, tautan disembunyikan (tempat tetap) supaya
              menu lengkap tidak sempat berkedip lalu mengecil untuk user yang sudah login. */}
          <div
            className={`hidden lg:flex items-center gap-4 xl:gap-6 flex-1 justify-center transition-opacity duration-200 ${
              status === "loading" ? "opacity-0" : "opacity-100"
            }`}
          >
            {navOptions.map((nav) => (
              <Link
                href={nav.href}
                key={nav.label}
                className={`text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                  isActive(nav.href) ? "text-primary-500 font-semibold" : navText
                }`}
              >
                {nav.label}
              </Link>
            ))}
          </div>

          {/* ── Kanan: Auth ── */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {status === "authenticated" ? (
              <div className="relative">
                <button
                  type="button"
                  aria-label="User menu"
                  onClick={() => setIsOpened(!isOpened)}
                  className="flex items-center gap-2 group"
                >
                  <div className="w-9 h-9 rounded-full overflow-hidden ring-2 ring-primary-500/50 group-hover:ring-primary-500 transition-all">
                    <Image
                      alt="User"
                      src="https://st3.depositphotos.com/6672868/13701/v/450/depositphotos_137014128-stock-illustration-user-profile-icon.jpg"
                      unoptimized
                      width={36}
                      height={36}
                      className="object-cover w-full h-full"
                    />
                  </div>
                  <span className="text-sm font-medium max-w-[100px] truncate text-gray-800">
                    {session.user?.nama}
                  </span>
                </button>
                {isOpened && (
                  <div className="absolute right-0 top-12 w-60 bg-white rounded-2xl shadow-xl border border-neutral-100 py-2 overflow-hidden">
                    <div className="px-4 py-3 border-b border-neutral-100">
                      <p className="font-semibold text-sm text-neutral-900 truncate">{session.user?.nama}</p>
                      <p className="text-xs text-gray-400 truncate">{session.user?.email}</p>
                    </div>
                    <Link
                      href={dashboardHref}
                      className="flex items-center px-4 py-3 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors"
                      onClick={() => setIsOpened(false)}
                    >
                      {dashboardLabel}
                    </Link>
                    <button
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="w-full flex items-center px-4 py-3 text-sm text-primary-500 hover:bg-primary-50 transition-colors disabled:opacity-60"
                    >
                      {signingOut ? "Keluar..." : "Sign Out"}
                    </button>
                  </div>
                )}
              </div>
            ) : status === "loading" ? null : (
              <>
                <SecondaryButton
                  onClick={() => router.push("/auth/login")}
                  type="button"
                  className="font-bold text-sm px-5 py-2"
                >
                  Masuk
                </SecondaryButton>
                {tampilkanDaftar && (
                  <TertiaryLinkButton href="/auth/register" className="font-bold text-sm px-5 py-2">
                    Daftar
                  </TertiaryLinkButton>
                )}
              </>
            )}
          </div>

          {/* ── Hamburger mobile ── */}
          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setIsExpanded(!isExpanded)}
            className="block lg:hidden text-gray-700"
          >
            {isExpanded ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <HamburgerIcon />
            )}
          </button>
        </div>

        {/* ── Mobile menu ── */}
        {/* Navbar fixed: menu dibatasi setinggi layar yang terlihat (dvh, bukan vh —
            vh di HP ikut menghitung area di balik address bar) & bisa di-scroll,
            supaya Sign Out di paling bawah tetap terjangkau di layar pendek. */}
        {isExpanded && (
          <div className="lg:hidden border-t border-white/10 px-6 pt-5 pb-8 flex flex-col gap-4 bg-neutral-950/95 backdrop-blur-md max-h-[calc(100dvh-60px)] overflow-y-auto overscroll-contain">
            {navOptions.map((nav) => (
              <Link
                key={nav.label}
                href={nav.href}
                onClick={() => setIsExpanded(false)}
                className={`text-base font-medium transition-colors ${
                  isActive(nav.href) ? "text-primary-400 font-semibold" : "text-white/80 hover:text-primary-400"
                }`}
              >
                {nav.label}
              </Link>
            ))}
            <div className="h-px bg-white/10 my-1" />
            {status === "authenticated" ? (
              <>
                <button
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="text-primary-400 text-base font-medium text-left hover:text-primary-300 transition-colors disabled:opacity-60"
                >
                  {signingOut ? "Keluar..." : "Sign Out"}
                </button>
              </>
            ) : status === "loading" ? null : (
              <>
                <Link href="/auth/login" onClick={() => setIsExpanded(false)} className="text-primary-400 text-base font-medium">
                  Masuk
                </Link>
                {tampilkanDaftar && (
                  <Link href="/auth/register" onClick={() => setIsExpanded(false)} className="text-white/80 text-base font-medium">
                    Daftar
                  </Link>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
