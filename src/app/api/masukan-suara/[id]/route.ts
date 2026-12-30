import { getServerSession } from "@/lib/next-auth";
import { readUploadFile } from "@/lib/localUpload";
import prisma from "@/lib/prisma";
import { findOrLinkJuriByUser } from "@/queries/juri.query";

export const dynamic = "force-dynamic";

const EKSTENSI: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
};

function namaFile(bagian: string[], mime: string) {
  const ext = EKSTENSI[mime.split(";")[0].trim().toLowerCase()] ?? "webm";
  const dasar = bagian
    .map((b) => b.normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-"))
    .filter(Boolean)
    .join("_");
  return `${dasar || "Masukan-Suara"}.${ext}`;
}

// Memutar masukan suara juri. Yang boleh mendengar: Admin/Sie Lomba, juri
// pemilik rekaman, dan tim yang dinilai — tim boleh walau nilai belum dipublish
// (rekaman tidak memuat angka nilai; panitia ingin masukan sampai lebih cepat).
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params;
  const session = await getServerSession();
  if (!session?.user) return new Response("Tidak diizinkan", { status: 401 });

  const ms = await prisma.masukanSuara.findUnique({
    where: { id: params.id },
    include: {
      penilaian: { select: { tim: { select: { userId: true, nama_tim: true } } } },
      juri: { select: { nama: true } },
    },
  });
  if (!ms) return new Response("Tidak ditemukan", { status: 404 });

  const role = session.user.role ?? "";
  let boleh = ["ADMIN", "SIE_LOMBA"].includes(role);
  if (!boleh && role === "JURI") {
    const juri = await findOrLinkJuriByUser(session.user.id);
    boleh = juri?.id === ms.juriId;
  }
  if (!boleh) boleh = ms.penilaian.tim.userId === session.user.id;
  if (!boleh) return new Response("Tidak ditemukan", { status: 404 });

  const file = await readUploadFile(ms.file);
  if (!file) return new Response("Rekaman tidak ditemukan", { status: 404 });

  // ?unduh=1 → disimpan sebagai file (tombol Unduh di dashboard tim), bukan diputar.
  const unduh = new URL(req.url).searchParams.get("unduh") === "1";
  const headers: Record<string, string> = {
    "Content-Type": ms.mime,
    ...(unduh && {
      "Content-Disposition": `attachment; filename="${namaFile(["Masukan-Suara", ms.penilaian.tim.nama_tim, ms.juri.nama], ms.mime)}"`,
    }),
    "Accept-Ranges": "bytes",
    // Nama file berubah tiap rekam ulang, tapi isinya privat — jangan dicache proxy.
    "Cache-Control": "private, max-age=300",
  };

  // Safari (iPhone/iPad) hanya mau memutar audio kalau server melayani Range request.
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    const size = file.length;
    let start = range[1] ? Number(range[1]) : size - Number(range[2]);
    let end = range[1] && range[2] ? Number(range[2]) : size - 1;
    start = Math.max(0, start);
    end = Math.min(end, size - 1);
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    return new Response(new Uint8Array(file.subarray(start, end + 1)), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }

  return new Response(new Uint8Array(file), { headers: { ...headers, "Content-Length": String(file.length) } });
}
