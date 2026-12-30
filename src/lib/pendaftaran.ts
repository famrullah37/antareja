import type { Jenjang } from "@prisma/client";

// Aturan buka/tutup pendaftaran (diatur di /admin/pengaturan). Dipakai server
// action & halaman, supaya yang tampil sama dengan yang ditegakkan. Login
// sengaja tidak ikut ditutup: peserta & panitia masih memerlukannya.

export const PESAN_PENDAFTARAN_TUTUP = "Pendaftaran sudah ditutup";

// Tanggal kosong = tidak dibatasi.
export function pendaftaranDitutup(konfig: { pendaftaranDeadline: Date | null }) {
  return !!konfig.pendaftaranDeadline && konfig.pendaftaranDeadline.getTime() <= Date.now();
}

export function jenjangDibuka(
  konfig: { sdAktif: boolean; smpAktif: boolean; smaAktif: boolean; purnaAktif: boolean },
  jenjang: Jenjang
) {
  return { SD: konfig.sdAktif, SMP: konfig.smpAktif, SMA: konfig.smaAktif, PURNA: konfig.purnaAktif }[jenjang];
}
