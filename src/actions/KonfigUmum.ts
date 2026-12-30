"use server";

import { getServerSession } from "@/lib/next-auth";
import { getKonfigUmum, upsertKonfigUmum, type TimelineItem } from "@/queries/konfigUmum.query";
import { revalidatePath } from "next/cache";
import { parseWibDatetimeLocal } from "@/lib/datetime";
import { parseVideoUrl } from "@/lib/videoUrl";
import { isHttpUrl } from "@/lib/safeUrl";
import { catatPerubahanRekening } from "@/lib/rekeningLog";
import { catatLog } from "@/lib/activityLog";
import { imageUploader, validateUploadFile } from "./fileUploader";
import { saveUploadFile } from "@/lib/localUpload";

async function requireAdmin() {
  const session = await getServerSession();
  if (session?.user?.role !== "ADMIN") throw new Error("Forbidden");
}

export async function saveKonfigUmum(data: FormData) {
  await requireAdmin();
  const countdownRaw = data.get("countdownTarget") as string;
  const countdownAktif = data.get("countdownAktif") === "on";
  const pendaftaranDeadlineRaw = data.get("pendaftaranDeadline") as string;
  const biayaSD = parseInt(data.get("biayaSD") as string);
  const biayaSDDP = parseInt(data.get("biayaSDDP") as string);
  const biayaSMP = parseInt(data.get("biayaSMP") as string);
  const biayaSMPDP = parseInt(data.get("biayaSMPDP") as string);
  const biayaSMA = parseInt(data.get("biayaSMA") as string);
  const biayaSMADP = parseInt(data.get("biayaSMADP") as string);
  const biayaPurna = parseInt(data.get("biayaPurna") as string);
  const biayaPurnaDP = parseInt(data.get("biayaPurnaDP") as string);
  const bankNama = (data.get("bankNama") as string) || "";
  const bankNoRek = (data.get("bankNoRek") as string) || "";
  const bankAtasNama = (data.get("bankAtasNama") as string) || "";
  const sdAktif = data.get("sdAktif") === "on";
  const smpAktif = data.get("smpAktif") === "on";
  const smaAktif = data.get("smaAktif") === "on";
  const purnaAktif = data.get("purnaAktif") === "on";
  // Kuota per jenjang tidak lagi di sini — diatur Sie Lomba/admin lewat
  // saveKuotaTim di halaman Tim, jadi form Pengaturan tidak menimpanya.

  // Video Antareja — kosong = tidak ada video; kalau diisi harus YouTube / Google Drive / file video langsung.
  const videoUrlRaw = ((data.get("videoUrl") as string) || "").trim();
  if (videoUrlRaw && /drive\.google\.com\/drive\/(u\/\d+\/)?folders\//i.test(videoUrlRaw)) {
    return {
      success: false,
      message:
        "Link video berupa folder Google Drive, bukan file. Buka foldernya, klik kanan file videonya → Bagikan → Salin link (formatnya drive.google.com/file/d/...).",
    };
  }
  if (videoUrlRaw && !parseVideoUrl(videoUrlRaw)) {
    return {
      success: false,
      message: "Link video tidak dikenali. Gunakan link YouTube, Google Drive (file video), atau file .mp4/.webm langsung.",
    };
  }
  const videoUrl = videoUrlRaw || null;

  // Grup WhatsApp peserta — kosong = section disembunyikan dari dashboard tim.
  const grupWaUrlRaw = ((data.get("grupWaUrl") as string) || "").trim();
  if (grupWaUrlRaw && !isHttpUrl(grupWaUrlRaw)) {
    return { success: false, message: "Link grup WhatsApp harus diawali https://" };
  }
  const grupWaUrl = grupWaUrlRaw || null;

  // Semua section di PengaturanForm berbagi satu <form>, jadi field timeline
  // selalu ikut terkirim apa pun tombol "Simpan" yang diklik.
  const timeline: TimelineItem[] = [];
  for (let i = 1; i <= 4; i++) {
    const title = ((data.get(`timelineTitle${i}`) as string) || "").trim();
    const dateString = ((data.get(`timelineDate${i}`) as string) || "").trim();
    const jam = ((data.get(`timelineJam${i}`) as string) || "").trim();
    const description = ((data.get(`timelineDesc${i}`) as string) || "").trim();
    const icon = ((data.get(`timelineIcon${i}`) as string) || "").trim();
    if (!title || !dateString) {
      return { success: false, message: `Judul & tanggal tahap ${i} timeline wajib diisi` };
    }
    timeline.push({ title, dateString, ...(jam ? { jam } : {}), description, icon: icon || "📌" });
  }

  const countdownTarget = parseWibDatetimeLocal(countdownRaw);
  if (!countdownTarget) {
    return { success: false, message: "Target waktu tidak valid" };
  }
  // Opsional — kalau dikosongkan, Hero tidak menampilkan countdown pendaftaran.
  const pendaftaranDeadline = pendaftaranDeadlineRaw ? parseWibDatetimeLocal(pendaftaranDeadlineRaw) : null;
  if (pendaftaranDeadlineRaw && !pendaftaranDeadline) {
    return { success: false, message: "Tanggal penutupan pendaftaran tidak valid" };
  }
  for (const [label, n] of [
    ["SD", biayaSD], ["SD DP", biayaSDDP], ["SMP", biayaSMP],
    ["SMP DP", biayaSMPDP], ["SMA", biayaSMA], ["SMA DP", biayaSMADP],
    ["Purna", biayaPurna], ["Purna DP", biayaPurnaDP],
  ] as const) {
    if (!Number.isFinite(n) || n < 0) {
      return { success: false, message: `Biaya ${label} tidak valid` };
    }
  }

  // Juklak (PDF) — opsional, hanya ikut disimpan kalau admin upload file baru
  // (dikosongkan berarti tidak mengubah link Juklak yang sudah ada).
  const juklakFile = data.get("juklak") as File | null;
  let juklakUrl: string | undefined;
  if (juklakFile && juklakFile.size > 0) {
    const fileCheck = await validateUploadFile(juklakFile, { maxMB: 15, allowPdf: true });
    if (!fileCheck.valid) return { success: false, message: fileCheck.message };
    const buffer = Buffer.from(await juklakFile.arrayBuffer());
    if (buffer.subarray(0, 5).toString() !== "%PDF-") {
      return { success: false, message: "File Juklak harus berupa PDF" };
    }
    try {
      await saveUploadFile("juklak.pdf", buffer);
    } catch (e) {
      console.error("Gagal menyimpan Juklak:", e);
      return { success: false, message: "Gagal menyimpan file Juklak" };
    }
    juklakUrl = `/juklak?v=${Date.now()}`;
  }

  // Tanda tangan bendahara (gambar) — sama pola dengan Juklak, opsional.
  const bendaharaNama = (data.get("bendaharaNama") as string) || "";
  const ttdFile = data.get("bendaharaTtd") as File | null;
  let bendaharaTtdUrl: string | undefined;
  if (ttdFile && ttdFile.size > 0) {
    const fileCheck = await validateUploadFile(ttdFile);
    if (!fileCheck.valid) return { success: false, message: fileCheck.message };
    const upload = await imageUploader(Buffer.from(await ttdFile.arrayBuffer()));
    if (upload.error) return { success: false, message: upload.message };
    bendaharaTtdUrl = upload.data!.url;
  }

  try {
    const lama = await getKonfigUmum();
    await upsertKonfigUmum({
      countdownTarget,
      countdownAktif,
      pendaftaranDeadline,
      biayaSD, biayaSDDP, biayaSMP, biayaSMPDP, biayaSMA, biayaSMADP,
      biayaPurna, biayaPurnaDP,
      sdAktif, smpAktif, smaAktif, purnaAktif,
      videoUrl,
      grupWaUrl,
      bankNama, bankNoRek, bankAtasNama,
      timeline,
      bendaharaNama,
      ...(juklakUrl ? { juklakUrl } : {}),
      ...(bendaharaTtdUrl ? { bendaharaTtdUrl } : {}),
    });
    const biayaBaru = { biayaSD, biayaSDDP, biayaSMP, biayaSMPDP, biayaSMA, biayaSMADP, biayaPurna, biayaPurnaDP };
    const beda = (Object.keys(biayaBaru) as (keyof typeof biayaBaru)[])
      .filter((k) => lama[k] !== biayaBaru[k])
      .map((k) => `${k.replace("biaya", "")}: Rp${lama[k]} → Rp${biayaBaru[k]}`);
    if (beda.length) await catatLog("UBAH_BIAYA_PENDAFTARAN", beda.join(" · "));
    await catatPerubahanRekening("Rekening pendaftaran", "/admin/pengaturan", lama, { bankNama, bankNoRek, bankAtasNama });
    revalidatePath("/", "layout");
    return { success: true };
  } catch {
    return { success: false, message: "Gagal menyimpan konfigurasi" };
  }
}

// Kuota tim yang berlaga per jenjang — diatur Sie Lomba (dan admin) dari
// halaman Tim. Kosong = tidak dibatasi (null), bukan 0. Kuota dibandingkan
// dengan jumlah tim terkonfirmasi (lihat getKuotaJenjang di registrationForm).
export async function saveKuotaTim(data: FormData) {
  const session = await getServerSession();
  if (!["ADMIN", "SIE_LOMBA"].includes(session?.user?.role ?? "")) {
    return { success: false, message: "Forbidden" };
  }

  const kuota: Record<"kuotaSD" | "kuotaSMP" | "kuotaSMA" | "kuotaPurna", number | null> = {
    kuotaSD: null, kuotaSMP: null, kuotaSMA: null, kuotaPurna: null,
  };
  for (const key of Object.keys(kuota) as (keyof typeof kuota)[]) {
    const raw = ((data.get(key) as string) || "").trim();
    if (!raw) continue;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0 || n > 9999) {
      return { success: false, message: "Kuota harus bilangan bulat 0–9999 (kosongkan kalau tanpa batas)" };
    }
    kuota[key] = n;
  }

  try {
    await upsertKonfigUmum(kuota);
    revalidatePath("/", "layout");
    return { success: true };
  } catch {
    return { success: false, message: "Gagal menyimpan kuota" };
  }
}

// Popup informasi di beranda — form sendiri di Pengaturan (bukan bagian
// saveKonfigUmum) supaya bisa dinyalakan/diubah tanpa ikut validasi timeline dkk.
export async function savePopupInfo(data: FormData) {
  await requireAdmin();
  const popupAktif = data.get("popupAktif") === "on";
  const popupTampilKuota = data.get("popupTampilKuota") === "on";
  const popupJudul = ((data.get("popupJudul") as string) || "").trim();
  const popupIsi = ((data.get("popupIsi") as string) || "").trim();

  if (popupJudul.length > 120) return { success: false, message: "Judul maksimal 120 karakter" };
  if (popupIsi.length > 2000) return { success: false, message: "Isi maksimal 2000 karakter" };
  if (popupAktif && !popupJudul && !popupIsi && !popupTampilKuota) {
    return { success: false, message: "Popup aktif tapi kosong — isi judul/isi atau tampilkan kuota" };
  }

  try {
    await upsertKonfigUmum({ popupAktif, popupTampilKuota, popupJudul: popupJudul || null, popupIsi: popupIsi || null });
    revalidatePath("/", "layout");
    return { success: true, message: "Popup informasi disimpan" };
  } catch {
    return { success: false, message: "Gagal menyimpan popup informasi" };
  }
}
