"use server";

import prisma from "@/lib/prisma";
import { imageUploader, validateUploadFile } from "./fileUploader";
import { revalidatePath } from "next/cache";
import { getServerSession } from "@/lib/next-auth";
import { catatLog, pencatatKas } from "@/lib/activityLog";

async function requireAdmin() {
  const session = await getServerSession();
  if (session?.user?.role !== "ADMIN" && session?.user?.role !== "BENDAHARA")
    throw new Error("Forbidden");
}

export async function addKasTransaksi(data: FormData) {
  await requireAdmin();
  const tipe = data.get("tipe") as string;
  const keterangan = data.get("keterangan") as string;
  const vendor = (data.get("vendor") as string) || undefined;
  const satuan = (data.get("satuan") as string) || undefined;
  const qtyRaw = parseInt(data.get("qty") as string);
  const qty = Number.isNaN(qtyRaw) ? undefined : qtyRaw;
  const hargaRaw = parseInt(data.get("hargaSatuan") as string);
  const hargaSatuan = Number.isNaN(hargaRaw) ? undefined : hargaRaw;
  const jumlah =
    hargaSatuan !== undefined && qty !== undefined
      ? hargaSatuan * qty
      : parseInt(data.get("jumlah") as string);
  if (tipe !== "PEMASUKAN" && tipe !== "PENGELUARAN") return { success: false, message: "Tipe transaksi tidak valid" };
  if (!Number.isInteger(jumlah) || jumlah <= 0) return { success: false, message: "Jumlah harus lebih dari 0" };
  const tanggalRaw = data.get("tanggal") as string;
  const tanggal = tanggalRaw ? new Date(`${tanggalRaw}T12:00:00`) : undefined;
  const kategori = (data.get("kategori") as string) || "LAINNYA";
  const notaFile = data.get("nota") as File | null;

  let notaUrl: string | undefined;
  if (notaFile && notaFile.size > 0) {
    const fileCheck = await validateUploadFile(notaFile, { allowPdf: true });
    if (!fileCheck.valid) return { success: false, message: fileCheck.message };
    const buffer = Buffer.from(await notaFile.arrayBuffer());
    const result = await imageUploader(buffer);
    if (result.error) return { success: false, message: result.message };
    notaUrl = result.data?.url;
  }

  try {
    const pencatat = await pencatatKas();
    await prisma.kasTransaksi.create({
      data: { ...pencatat, tipe, keterangan, vendor, satuan, qty, hargaSatuan, jumlah, kategori, nota: notaUrl, sumber: "MANUAL", ...(tanggal && { createdAt: tanggal }) },
    });
    // createdAt = tanggal pilihan pengguna; waktu input sebenarnya di dicatatAt.
    await catatLog(
      "TAMBAH_KAS",
      `${tipe} Rp${jumlah.toLocaleString("id-ID")} — ${keterangan} [${kategori}]${tanggalRaw ? ` · tanggal transaksi ${tanggalRaw}` : ""}`
    );
    revalidatePath("/admin/kas");
    return { success: true };
  } catch {
    return { success: false, message: "Gagal menyimpan transaksi kas" };
  }
}
