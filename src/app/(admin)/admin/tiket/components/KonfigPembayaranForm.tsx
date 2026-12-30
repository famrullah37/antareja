"use client";

import { saveKonfigTiket } from "@/actions/Tiket";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";

type Konfig = {
  qrisUrl?: string | null;
  qrisPayload?: string | null;
  bankNama?: string | null;
  bankNoRek?: string | null;
  bankAtasNama?: string | null;
};

export default function KonfigPembayaranForm({
  konfig,
  bolehUbah,
}: {
  konfig: Konfig | null;
  bolehUbah: boolean;
}) {
  const [preview, setPreview] = useState(konfig?.qrisUrl ?? "");

  async function handleSave(data: FormData) {
    const toastId = toast.loading("Menyimpan...");
    const result = await saveKonfigTiket(data);
    if (result.success) {
      if (result.message) toast.warning(result.message, { id: toastId, duration: 6000 });
      else toast.success("Konfigurasi disimpan!", { id: toastId });
    } else {
      toast.error(result.message ?? "Gagal menyimpan", { id: toastId });
    }
  }

  return (
    <form
      action={handleSave}
      className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col gap-4"
    >
      <h3 className="font-semibold text-lg">Konfigurasi Pembayaran Online</h3>
      <p className="text-xs text-gray-400 -mt-2">Konfigurasi ini juga dipakai untuk pembayaran Galeri Foto Premium.</p>

      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">{bolehUbah ? "Upload Gambar QRIS" : "Gambar QRIS"}</label>
          {konfig?.qrisUrl && (
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                konfig.qrisPayload ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
              }`}
            >
              {konfig.qrisPayload ? "QRIS Dinamis Aktif" : "Kode QRIS Tidak Terbaca"}
            </span>
          )}
        </div>
        {preview && (
          <Image
            src={preview}
            alt="QRIS"
            width={160}
            height={160}
            className="rounded-lg border border-neutral-200 object-contain"
            unoptimized={preview.startsWith("blob:")}
          />
        )}
        {bolehUbah ? (
          <>
            <input
              type="file"
              name="qris"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setPreview(URL.createObjectURL(f));
              }}
              className="text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-600 hover:file:bg-primary-100"
            />
            <span className="text-xs text-gray-400">Kosongkan jika tidak ingin mengubah gambar</span>
          </>
        ) : (
          <span className="text-xs text-gray-400">Rekening dan QRIS hanya bisa diganti oleh Admin</span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium">Nama Bank</label>
        <input
          disabled={!bolehUbah}
          name="bankNama"
          defaultValue={konfig?.bankNama ?? ""}
          placeholder="BCA / BRI / Mandiri / BNI..."
          className="border border-neutral-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium">Nomor Rekening</label>
        <input
          disabled={!bolehUbah}
          name="bankNoRek"
          defaultValue={konfig?.bankNoRek ?? ""}
          placeholder="1440027643102"
          className="border border-neutral-300 rounded-lg px-3 py-2 text-sm font-mono"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium">Atas Nama</label>
        <input
          disabled={!bolehUbah}
          name="bankAtasNama"
          defaultValue={konfig?.bankAtasNama ?? ""}
          placeholder="Nama Pemilik Rekening"
          className="border border-neutral-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      {bolehUbah && (
        <button
          type="submit"
          className="bg-primary-500 text-white rounded-lg py-2 text-sm font-semibold hover:bg-primary-600 transition-colors"
        >
          Simpan Konfigurasi
        </button>
      )}
    </form>
  );
}
