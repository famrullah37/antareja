// React 19 otomatis mengosongkan <form action={...}> setelah action selesai, termasuk
// saat gagal, sehingga isian peserta hilang hanya karena satu kolom salah.
// JagaIsianForm menahan pengosongan otomatis itu; form hanya kosong lewat fungsi ini.
const disengaja = new WeakSet<HTMLFormElement>();

export function kosongkanForm(form: HTMLFormElement | null | undefined) {
  if (!form) return;
  disengaja.add(form);
  form.reset();
  disengaja.delete(form);
}

export function tahanResetOtomatis(e: Event) {
  if (e.target instanceof HTMLFormElement && !disengaja.has(e.target)) e.preventDefault();
}
