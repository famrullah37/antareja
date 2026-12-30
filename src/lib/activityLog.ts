import prisma from "@/lib/prisma";
import { getServerSession } from "@/lib/next-auth";

// Gagal mencatat log TIDAK BOLEH menggagalkan aksi utama yang sedang
// berjalan (verifikasi pembayaran, dst) — sama seperti pola email non-fatal
// di tempat lain (mis. verifikasiFoto di Galeri.ts).
async function tulisLog(data: {
  userId: string | null;
  userNama: string;
  userRole: string;
  aksi: string;
  detail?: string;
}) {
  try {
    await prisma.activityLog.create({ data: { ...data, detail: data.detail ?? null } });
  } catch (e) {
    console.error("Gagal mencatat log aktivitas:", e);
  }
}

// Dipakai di dalam server action yang sudah lewat requireAdmin/dst — ambil
// identitas dari sesi yang sedang login, jadi pemanggil cukup kasih aksi &
// detailnya saja.
export async function catatLog(aksi: string, detail?: string) {
  const session = await getServerSession();
  if (!session?.user?.id) return; // tidak ada sesi (mis. dipanggil dari webhook) — jangan dipaksakan
  await tulisLog({
    userId: session.user.id,
    userNama: session.user.nama,
    userRole: session.user.role,
    aksi,
    detail,
  });
}

// Pembuat catatan kas (disalin sebagai teks: akun bisa dihapus setelah kegiatan).
// Panggil SEBELUM membuka transaksi database, karena membaca sesi juga memakai database.
export async function pencatatKas() {
  const user = (await getServerSession())?.user;
  return { dibuatOlehId: user?.id ?? null, dibuatOleh: user?.nama ?? "Sistem" };
}

// Percobaan login gagal. Yang diketik di kolom email hanya dicatat bila berbentuk
// email — orang kadang salah mengetik password di sana.
export async function catatLogLoginGagal(
  email: string,
  ip: string,
  user: { id: string; nama: string; role: string } | null
) {
  const diketik = /^[^\s@]+@[^\s@]+$/.test(email.trim()) ? email.trim().slice(0, 254) : "(bukan email)";
  await tulisLog({
    userId: user?.id ?? null,
    userNama: user?.nama ?? "Tidak dikenal",
    userRole: user?.role ?? "-",
    aksi: "LOGIN_GAGAL",
    detail: `${user ? "Password salah" : "Email tidak terdaftar"} — ${diketik} · IP ${ip}`,
  });
}

// Dipakai khusus dari authorize() next-auth, sebelum session/jwt callback
// terbentuk — identitas user dikirim langsung, bukan diambil dari sesi.
export async function catatLogLogin(user: { id: string; nama: string; role: string }) {
  await tulisLog({
    userId: user.id,
    userNama: user.nama,
    userRole: user.role,
    aksi: "LOGIN",
  });
}
