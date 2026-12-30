import { pendaftaranDitutup } from "@/lib/pendaftaran";
import { getKonfigUmum } from "@/queries/konfigUmum.query";
import Footer from "../components/global/Footer";
import Navbar from "../components/global/Navbar";
import WhatsAppButton from "../components/global/WhatsAppButton";

// Layout membaca database: tanpa ini halaman tanpa data (mis. login) dibuat saat
// build, padahal database belum tersedia & statusnya akan membeku.
export const dynamic = "force-dynamic";

export default async function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const tampilkanDaftar = !pendaftaranDitutup(await getKonfigUmum());
  return (
    <>
      <Navbar tampilkanDaftar={tampilkanDaftar} />
      <main className="mt-[64px] lg:mt-[76px] overflow-hidden">
        {children}
        <Footer tampilkanDaftar={tampilkanDaftar} />
      </main>
      <WhatsAppButton />
    </>
  );
}
