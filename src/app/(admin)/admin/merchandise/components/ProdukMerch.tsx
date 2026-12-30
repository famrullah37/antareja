"use client";

import { kosongkanForm } from "@/lib/kosongkanForm";
import {
  createMerchandise,
  deleteMerchandise,
  hapusFotoMerchandise,
  toggleAktifMerchandise,
  ubahStokMerch,
  updateMerchandise,
} from "@/actions/Merchandise";
import SubmitButton from "@/app/components/global/SubmitButton";
import type { Merchandise, StokMerch } from "@prisma/client";
import { daftarUkuran } from "@/lib/merchandise";
import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

const inputCls = "border border-neutral-300 rounded-lg px-3 py-2 text-sm w-full min-w-0";

type Produk = Merchandise & { stokReady: StokMerch[] };

// Tata letak dibuat aman untuk kartu sempit (edit) maupun form lebar (tambah):
// label pendek di atas, keterangan kecil di bawah input — tidak ada kolom yang
// terjepit sampai angkanya terpotong.
function FieldsProduk({ p }: { p?: Merchandise }) {
  const labelCls = "text-sm font-medium";
  const hintCls = "text-xs text-gray-500";
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label className={labelCls}>Nama Produk</label>
        <input name="nama" required defaultValue={p?.nama} placeholder="Kaos Antareja" className={inputCls} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1 min-w-0">
          <label className={labelCls}>Harga Beli</label>
          <input name="hargaBeli" type="number" min={0} defaultValue={p?.hargaBeli ?? ""} placeholder="60000" className={inputCls} />
          <span className={hintCls}>Dari vendor (opsional)</span>
        </div>
        <div className="flex flex-col gap-1 min-w-0">
          <label className={labelCls}>Harga Jual</label>
          <input name="harga" type="number" min={1} required defaultValue={p?.harga} placeholder="85000" className={inputCls} />
          <span className={hintCls}>Ke pembeli</span>
        </div>
      </div>
      <div className="grid grid-cols-[1fr_88px] gap-3">
        <div className="flex flex-col gap-1 min-w-0">
          <label className={labelCls}>Pilihan Ukuran</label>
          <input name="ukuran" defaultValue={p?.ukuran ?? ""} placeholder="S,M,L,XL,XXL" className={inputCls} />
          <span className={hintCls}>Pisah koma, kosongkan jika tidak ada</span>
        </div>
        <div className="flex flex-col gap-1 min-w-0">
          <label className={labelCls}>Urutan</label>
          <input name="urutan" type="number" defaultValue={p?.urutan ?? 0} className={inputCls} />
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <label className={labelCls}>Deskripsi</label>
        <textarea name="deskripsi" rows={3} defaultValue={p?.deskripsi ?? ""} placeholder="Bahan cotton combed 30s, sablon plastisol" className={inputCls} />
      </div>
    </div>
  );
}

// Stok ready (barang jadi) per ukuran — dipakai saat penjualan ready stock dibuka.
function StokReady({ p }: { p: Produk }) {
  const ukuranList = daftarUkuran(p.ukuran);
  const baris = ukuranList.length ? ukuranList : [""];
  const stokDari = (u: string) => p.stokReady.find((s) => s.ukuran === u)?.stok ?? 0;
  const total = baris.reduce((s, u) => s + stokDari(u), 0);
  const [delta, setDelta] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function ubah(u: string, tanda: 1 | -1) {
    const n = parseInt(delta[u] ?? "");
    if (!Number.isInteger(n) || n <= 0) return toast.error("Isi jumlah lebih dari 0");
    startTransition(async () => {
      const r = await ubahStokMerch(p.id, u, n * tanda);
      if (r.success) {
        toast.success(`Stok ${tanda > 0 ? "ditambah" : "dikurangi"} ${n}`);
        setDelta((d) => ({ ...d, [u]: "" }));
      } else toast.error(r.message ?? "Gagal mengubah stok");
    });
  }

  return (
    <details className="border border-neutral-200 rounded-lg">
      <summary className="px-3 py-2 text-sm font-medium cursor-pointer select-none">
        Stok Ready <span className="text-gray-500 font-normal">— total {total}</span>
      </summary>
      <div className="px-3 pb-3 flex flex-col gap-1.5">
        {baris.map((u) => (
          <div key={u} className="flex items-center gap-2 text-sm">
            <span className="w-12 font-medium truncate">{u || "—"}</span>
            <span className={`w-10 text-right font-semibold ${stokDari(u) === 0 ? "text-red-600" : ""}`}>{stokDari(u)}</span>
            <input
              type="number"
              min={1}
              value={delta[u] ?? ""}
              onChange={(e) => setDelta((d) => ({ ...d, [u]: e.target.value }))}
              placeholder="Jml"
              className="border border-neutral-300 rounded-md px-2 py-1 text-sm w-16 min-w-0"
            />
            <button type="button" disabled={pending} onClick={() => ubah(u, 1)} className="border border-green-300 text-green-700 rounded-md px-2 py-1 text-xs font-bold disabled:opacity-50" aria-label="Tambah stok">
              +
            </button>
            <button type="button" disabled={pending} onClick={() => ubah(u, -1)} className="border border-red-300 text-red-700 rounded-md px-2 py-1 text-xs font-bold disabled:opacity-50" aria-label="Kurangi stok">
              −
            </button>
          </div>
        ))}
      </div>
    </details>
  );
}

function InputGambar({ wajib }: { wajib?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium">
        {wajib ? "Gambar Produk" : "Tambah Gambar"}{" "}
        <span className="text-gray-400 font-normal">— bisa pilih beberapa (maks. 6, 10MB/gambar), gambar pertama = sampul</span>
      </label>
      <input
        name="fotos"
        type="file"
        accept="image/*"
        multiple
        required={wajib}
        className="border border-neutral-200 py-2 px-3 rounded-lg text-sm file:bg-primary-500 file:text-white file:rounded-md file:border-none file:py-1 file:px-3"
      />
    </div>
  );
}

function KartuAdmin({ p }: { p: Produk }) {
  const [edit, setEdit] = useState(false);

  async function handleUpdate(data: FormData) {
    const toastId = toast.loading("Menyimpan...");
    const r = await updateMerchandise(data, p.id);
    if (r.success) {
      toast.success("Produk disimpan", { id: toastId });
      setEdit(false);
    } else toast.error(r.message ?? "Gagal menyimpan", { id: toastId });
  }

  async function handleHapusFoto(url: string) {
    const r = await hapusFotoMerchandise(p.id, url);
    if (r.success) toast.success("Gambar dihapus");
    else toast.error(r.message ?? "Gagal menghapus gambar");
  }

  async function handleToggle() {
    const r = await toggleAktifMerchandise(p.id, !p.aktif);
    if (!r.success) toast.error("Gagal mengubah status");
  }

  async function handleDelete() {
    if (!confirm(`Hapus produk "${p.nama}"? Pesanan yang sudah ada tidak terpengaruh.`)) return;
    const r = await deleteMerchandise(p.id);
    if (r.success) toast.success("Produk dihapus");
    else toast.error("Gagal menghapus");
  }

  return (
    <div className={`bg-white rounded-xl border border-neutral-200 p-4 flex flex-col gap-3 ${p.aktif ? "" : "opacity-60"}`}>
      <div className="flex gap-2 overflow-x-auto">
        {p.fotos.map((f) => (
          <div key={f} className="relative w-20 h-20 shrink-0 rounded-lg overflow-hidden bg-neutral-100">
            <Image src={f} alt={p.nama} fill sizes="80px" className="object-cover" />
            {edit && p.fotos.length > 1 && (
              <button
                type="button"
                onClick={() => handleHapusFoto(f)}
                aria-label="Hapus gambar"
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white text-xs leading-none"
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>

      {edit ? (
        <form action={handleUpdate} className="flex flex-col gap-3">
          <FieldsProduk p={p} />
          <InputGambar />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEdit(false)} className="px-4 py-2 text-sm rounded-lg border border-neutral-300">
              Batal
            </button>
            <SubmitButton text="Simpan" />
          </div>
        </form>
      ) : (
        <>
          <div>
            <p className="font-semibold">{p.nama}</p>
            <p className="text-sm">
              <span className="text-gray-500">Jual</span>{" "}
              <b className="text-primary-500">Rp{p.harga.toLocaleString("id-ID")}</b>
              <span className="text-gray-500"> · Beli </span>
              {p.hargaBeli == null ? (
                <span className="text-amber-600">belum diisi</span>
              ) : (
                <b>Rp{p.hargaBeli.toLocaleString("id-ID")}</b>
              )}
            </p>
            {p.hargaBeli != null && (
              <p className={`text-xs font-semibold ${p.harga - p.hargaBeli < 0 ? "text-red-600" : "text-green-700"}`}>
                {p.harga - p.hargaBeli < 0 ? "Rugi" : "Laba"} Rp{Math.abs(p.harga - p.hargaBeli).toLocaleString("id-ID")}/barang
              </p>
            )}
            {p.ukuran && <p className="text-xs text-gray-500">Ukuran: {p.ukuran.split(",").join(", ")}</p>}
            {!p.aktif && <p className="text-xs text-red-500 font-medium">Disembunyikan</p>}
          </div>
          <StokReady p={p} />
          <div className="flex flex-wrap gap-2 text-xs">
            <button onClick={() => setEdit(true)} className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100">
              Edit
            </button>
            <button onClick={handleToggle} className="px-3 py-1.5 rounded-lg bg-neutral-100 text-neutral-700 hover:bg-neutral-200">
              {p.aktif ? "Sembunyikan" : "Tampilkan"}
            </button>
            <button onClick={handleDelete} className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100">
              Hapus
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function ProdukMerch({ produk }: { produk: Produk[] }) {
  const formRef = useRef<HTMLFormElement>(null);

  async function handleCreate(data: FormData) {
    const toastId = toast.loading("Mengunggah gambar & menyimpan...");
    const r = await createMerchandise(data);
    if (r.success) {
      toast.success("Produk ditambahkan", { id: toastId });
      kosongkanForm(formRef.current);
    } else toast.error(r.message ?? "Gagal menambahkan produk", { id: toastId });
  }

  return (
    <div className="flex flex-col gap-4">
      <form ref={formRef} action={handleCreate} className="bg-white rounded-xl border border-neutral-200 p-6 flex flex-col gap-3 max-w-2xl">
        <h3 className="font-semibold text-lg">Tambah Produk</h3>
        <FieldsProduk />
        <InputGambar wajib />
        <div className="flex justify-end">
          <SubmitButton text="Tambah Produk" />
        </div>
      </form>

      <h2 className="text-xl font-semibold">Daftar Produk</h2>
      {produk.length === 0 ? (
        <p className="text-gray-400 text-sm">Belum ada produk.</p>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {produk.map((p) => (
            <KartuAdmin key={p.id} p={p} />
          ))}
        </div>
      )}
    </div>
  );
}
