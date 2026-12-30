export const dynamic = "force-dynamic";
import {
  findDantonMap,
  findKonfigVoting,
  findTimsForVoting,
  findVotingTallyMap,
  getKategoriList,
} from "@/queries/voting.query";
import { findKonfigTiket } from "@/queries/tiket.query";
import { getKonfigUmum } from "@/queries/konfigUmum.query";
import { cekJendelaVoting } from "@/actions/Voting";
import VoteForm from "./VoteForm";
import VotingCountdownBanner from "./VotingCountdownBanner";
import InfoHalaman from "../components/InfoHalaman";
import prisma from "@/lib/prisma";
import { siteConfig } from "@/config/site";

import type { Metadata } from "next";

type VoteSearchParams = { tim?: string; kategori?: string };

// Berapa menit sebelum voting ditutup papan peringkat & jumlah suara disembunyikan.
const PERINGKAT_DITUTUP_MENIT = 10;

const METADATA_UMUM: Metadata = {
  title: { absolute: "Vote Tim Favorit LPKBB Antareja 2026 | Lomba Paskibra SMK Telkom Malang" },
  description:
    "Dukung dan vote tim paskibra favoritmu di LPKBB Antareja 2026, SMK Telkom Malang. Pantau papan peringkat dukungan tim secara langsung.",
};

// Link yang dibagikan per tim/pelatih/danton (/vote?tim=..&kategori=..) dapat
// judul & deskripsi sendiri supaya preview di WhatsApp menyebut siapa yang
// didukung. Tim tidak dikenal → metadata umum halaman vote.
export async function generateMetadata(props: { searchParams: Promise<VoteSearchParams> }): Promise<Metadata> {
  const searchParams = await props.searchParams;
  if (!searchParams.tim) return METADATA_UMUM;
  const [tim, konfigVoting] = await Promise.all([
    prisma.tim.findFirst({
      where: { id: searchParams.tim, confirmed: true },
      select: {
        nama_tim: true,
        asal_sekolah: true,
        pelatih: true,
        foto: true,
        anggotas: { where: { posisi: "DANTON" }, select: { nama: true }, take: 1 },
      },
    }),
    findKonfigVoting(),
  ]);
  if (!tim) return METADATA_UMUM;
  const kategori =
    getKategoriList(konfigVoting).find((k) => k.key === searchParams.kategori) ?? getKategoriList(konfigVoting)[0];
  const nama =
    kategori.unit === "PELATIH"
      ? tim.pelatih
      : kategori.unit === "DANTON"
        ? tim.anggotas[0]?.nama
        : tim.nama_tim;
  if (!nama) return METADATA_UMUM;
  const judul =
    kategori.unit === "TIM"
      ? `Dukung ${nama} — ${tim.asal_sekolah}`
      : `Dukung ${nama} (${kategori.label}, ${tim.nama_tim} — ${tim.asal_sekolah})`;
  const gambar = tim.foto ?? `${siteConfig.url}${siteConfig.ogImage}`;
  const deskripsi = `Vote ${kategori.label} LPKBB Antareja 2026: beri dukunganmu untuk ${nama} dan pantau papan peringkatnya secara langsung.`;
  return {
    title: { absolute: `${judul} | Vote LPKBB Antareja 2026` },
    description: deskripsi,
    // openGraph/twitter halaman menggantikan (bukan menggabung) milik layout,
    // jadi siteName/locale/gambar diisi ulang — gambar = foto tim kalau ada.
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      title: judul,
      description: deskripsi,
      images: [gambar],
    },
    twitter: { card: "summary_large_image", title: judul, description: deskripsi, images: [gambar] },
    // Satu halaman vote untuk mesin pencari; varian per tim hanya untuk dibagikan.
    alternates: { canonical: "/vote" },
  };
}

export default async function VotePage(props: { searchParams: Promise<VoteSearchParams> }) {
  const searchParams = await props.searchParams;
  const [tims, konfigVoting, dantonMap, tallyMap, konfigTiket, konfigUmum] = await Promise.all([
    findTimsForVoting(),
    findKonfigVoting(),
    findDantonMap(),
    findVotingTallyMap(),
    findKonfigTiket(),
    getKonfigUmum(),
  ]);
  // Tab jenjang di /vote hanya untuk jenjang yang aktif (toggle "Jenjang Aktif"
  // di Pengaturan). Tim di jenjang nonaktif tetap muncul di "Semua Jenjang".
  const jenjangAktif = [
    konfigUmum.sdAktif && "SD",
    konfigUmum.smpAktif && "SMP",
    konfigUmum.smaAktif && "SMA",
    konfigUmum.purnaAktif && "PURNA",
  ].filter((j): j is string => !!j);
  const kategoriList = getKategoriList(konfigVoting);
  // QRIS voting sengaja ikut punya Tiket/Galeri Foto Premium (satu sumber),
  // lihat komentar di schema.prisma model KonfigTiket.
  const konfig = konfigVoting ? { ...konfigVoting, qrisUrl: konfigTiket?.qrisUrl ?? null } : null;

  // Pakai fungsi yang sama persis dengan yang menegakkan aturan di server
  // (reserveKodeVoting/submitVote) — supaya banner yang ditampilkan tidak
  // pernah beda dari status yang sesungguhnya ditegakkan.
  const status = await cekJendelaVoting(konfig);

  // Peringkat ditutup 10 menit terakhir sebelum voting tutup: angka suara &
  // urutan tidak dikirim ke browser sama sekali (bukan cuma disembunyikan
  // tampilannya), tim diurutkan menurut nama. Voting tetap bisa dilakukan.
  const freezeAt = konfig?.tutupPada
    ? new Date(konfig.tutupPada.getTime() - PERINGKAT_DITUTUP_MENIT * 60_000)
    : null;
  const peringkatDitutup = status.open && !!freezeAt && new Date() >= freezeAt;
  const timsTampil = peringkatDitutup
    ? tims.map((t) => ({ ...t, totalVote: 0 })).sort((a, b) => a.nama_tim.localeCompare(b.nama_tim))
    : tims;

  return (
    <>
    <section className="max-w-3xl mx-auto py-12 px-4">
      <h1 className="text-3xl font-bold mb-2">Dukung Tim Favoritmu</h1>
      <p className="text-gray-500 mb-8">
        Berikan dukungan berbayar untuk tim LPKBB Antareja 2026 favoritmu. Setiap dukungan yang terverifikasi dihitung sebagai 1 suara.
      </p>

      {!konfig?.aktif ? (
        <div className="bg-gray-50 rounded-2xl p-8 text-center text-gray-400">
          Voting dukungan belum dibuka. Pantau terus website ini.
        </div>
      ) : status.belumMulai ? (
        <VotingCountdownBanner target={konfig.mulaiPada!} label="Voting dibuka dalam" tone="buka" />
      ) : status.sudahTutup ? (
        <div className="bg-gray-50 rounded-2xl p-8 text-center text-gray-400">
          Voting dukungan sudah ditutup. Terima kasih atas partisipasinya!
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {konfig?.tutupPada && (
            <VotingCountdownBanner target={konfig.tutupPada} label="Voting ditutup dalam" tone="tutup" />
          )}
          <VoteForm
            tims={timsTampil}
            konfig={konfig}
            kategoriList={kategoriList}
            dantonMap={dantonMap}
            tallyMap={peringkatDitutup ? {} : tallyMap}
            peringkatDitutup={peringkatDitutup}
            freezeAt={freezeAt?.toISOString() ?? null}
            linkTimId={searchParams.tim ?? null}
            linkKategori={searchParams.kategori ?? null}
            jenjangAktif={jenjangAktif}
          />
        </div>
      )}
    </section>
    <InfoHalaman path="/vote" label="Vote Tim Favorit" judul="Cara Kerja Vote Tim Favorit">
      <p>
        Vote Tim Favorit LPKBB Antareja 2026 adalah dukungan dari penonton, alumni, dan keluarga untuk tim paskibra
        peserta. Pilih tim, tentukan jumlah dukungan, lalu bayar sesuai nominal yang tertera. Setiap dukungan yang
        sudah diverifikasi panitia dihitung sebagai satu suara dan langsung masuk ke papan peringkat.
      </p>
      <p>
        Vote dukungan terpisah dari penilaian juri, sehingga tidak memengaruhi nilai lomba. Selain Tim Favorit,
        panitia dapat membuka kategori dukungan lain selama periode voting berlangsung.
      </p>
    </InfoHalaman>
    </>
  );
}
