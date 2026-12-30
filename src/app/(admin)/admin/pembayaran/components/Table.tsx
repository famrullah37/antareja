"use client";
import { approvePayment } from "@/actions/pembayaran";
import { TimPembayaranRingkas } from "@/types/entityRelations";
import { useRouter } from "next-nprogress-bar";
import { useEffect, useState } from "react";
import DataTable, { TableColumn } from "react-data-table-component";
import { toast } from "sonner";
import { timSlug } from "@/lib/timSlug";

function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n);
}

export default function TimTable({ data }: { data: TimPembayaranRingkas[] }) {
  const [loader, setLoader] = useState(true);
  // Tim yang sedang dikonfirmasi — tombolnya dinonaktifkan supaya tidak terklik
  // dua kali selama proses (kuitansi & email butuh beberapa detik).
  const [proses, setProses] = useState<string | null>(null);
  const router = useRouter();

  async function handleApprove(e: React.MouseEvent, timId: string, isDP: boolean) {
    e.stopPropagation();
    if (proses) return;
    setProses(timId);
    const toastId = toast.loading("Mengkonfirmasi... (membuat & mengirim kuitansi)");
    try {
      const result = await approvePayment(timId, isDP);
      if (result.success) toast.success(result.message ?? "Pembayaran terkonfirmasi!", { id: toastId, duration: result.message ? 6000 : 4000 });
      else toast.error("Gagal konfirmasi", { id: toastId });
    } finally {
      setProses(null);
    }
  }

  const columns: TableColumn<TimPembayaranRingkas>[] = [
    {
      name: "Nama tim",
      selector: (row) => row.nama_tim,
      sortable: true,
    },
    {
      name: "Asal Sekolah",
      selector: (row) => row.asal_sekolah,
      sortable: true,
    },
    {
      name: "Jenjang",
      selector: (row) => row.jenjang,
      sortable: true,
    },
    {
      name: "Tipe Pembayaran",
      cell: (row) =>
        row.pembayaran?.isDP ? (
          <div className="flex flex-col items-start gap-1">
            <span className="bg-primary-500 text-white rounded-2xl py-2 px-3 text-center text-sm">
              DP 50%
            </span>
            {row.pembayaran.pelunasanBukti && (
              <span className="bg-yellow-100 text-yellow-800 rounded-2xl py-1 px-2 text-xs font-semibold">
                Bukti pelunasan masuk
              </span>
            )}
          </div>
        ) : (
          <span className="bg-green-500 text-white rounded-2xl py-2 px-3 text-center text-sm">
            Full
          </span>
        ),
      sortable: false,
    },
    {
      name: "Kode / Total",
      cell: (row) =>
        row.pembayaran?.kodeUnik && row.pembayaran?.totalBayar ? (
          <div className="text-xs">
            <div className="font-mono font-bold text-primary-600 tracking-widest">
              #{row.pembayaran.kodeUnik}
            </div>
            <div className="text-gray-500">{formatRupiah(row.pembayaran.totalBayar)}</div>
          </div>
        ) : (
          <span className="text-gray-300 text-xs">-</span>
        ),
      sortable: false,
    },
    {
      name: "Status",
      cell: (row) =>
        row.confirmed ? (
          <span className="bg-green-500 text-white rounded-2xl py-2 px-3 text-center text-sm">
            Terkonfirmasi
          </span>
        ) : (
          <span className="bg-yellow-400 text-white rounded-2xl py-2 px-3 text-center text-sm">
            Menunggu
          </span>
        ),
      sortable: false,
    },
    {
      name: "Aksi",
      cell: (row) =>
        !row.confirmed && row.pembayaran ? (
          <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={(e) => handleApprove(e, row.id, false)}
              disabled={!!proses}
              className="disabled:opacity-50 disabled:cursor-wait bg-green-500 hover:bg-green-600 text-white text-xs font-semibold px-2 py-1.5 rounded-lg transition-colors"
            >
              Lunas
            </button>
            <button
              onClick={(e) => handleApprove(e, row.id, true)}
              disabled={!!proses}
              className="disabled:opacity-50 disabled:cursor-wait bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold px-2 py-1.5 rounded-lg transition-colors"
            >
              DP
            </button>
          </div>
        ) : null,
      sortable: false,
    },
  ];

  useEffect(() => {
    setLoader(false);
  }, []);

  if (loader) return <div>Loading</div>;

  // Yang belum dikonfirmasi tampil paling atas; urutan asli tetap dalam tiap kelompok.
  const sorted = [...data].sort((a, b) => Number(a.confirmed) - Number(b.confirmed));

  return (
    <div className="p-2 rounded-md bg-white">
      <DataTable
        columns={columns}
        data={sorted}
        pagination
        highlightOnHover
        customStyles={{
          cells: {
            style: { "&:hover": { cursor: "pointer" } },
          },
        }}
        onRowClicked={(row) => router.push(`/admin/pembayaran/${timSlug(row)}`)}
      />
    </div>
  );
}
