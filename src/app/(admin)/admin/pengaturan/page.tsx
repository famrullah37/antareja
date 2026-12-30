export const dynamic = "force-dynamic";
import { wajibAksesHalaman } from "@/lib/wajibAkses";
import { H1 } from "@/app/components/global/Text";
import { getKonfigUmum, type TimelineItem } from "@/queries/konfigUmum.query";
import PengaturanForm from "./components/PengaturanForm";
import DokumenPesertaForm from "./components/DokumenPesertaForm";
import PopupInfoForm from "./components/PopupInfoForm";
import type { DokumenPeserta } from "@/lib/dokumenPeserta";

export default async function PengaturanPage() {
  await wajibAksesHalaman("/admin/pengaturan");
  const konfig = await getKonfigUmum();

  return (
    <div className="flex flex-col gap-6">
      <H1>Pengaturan</H1>
      <PengaturanForm konfig={{ ...konfig, timeline: konfig.timeline as TimelineItem[] | null }} />
      <PopupInfoForm konfig={konfig} />
      {/* Form terpisah (bukan bagian PengaturanForm) — tiap file diupload
          sendiri supaya tidak ikut menambah ukuran submit pengaturan umum. */}
      <DokumenPesertaForm dokumen={(konfig.dokumenPeserta ?? {}) as DokumenPeserta} />
    </div>
  );
}
