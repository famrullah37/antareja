import Link from "next/link";
import { H3, P } from "@/app/components/global/Text";

export default function PendaftaranDitutup({ deadline, sudahLogin }: { deadline: Date; sudahLogin?: boolean }) {
  const tanggal = deadline.toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
  return (
    <div className="flex justify-center items-center my-6 sm:my-[54px] mx-4 sm:mx-[40px] lg:mx-[108px]">
      <div className="bg-white w-full sm:w-[458px] rounded-[24px] p-5 sm:p-[30px] flex flex-col gap-4 sm:gap-6 text-center">
        <H3>Pendaftaran Sudah Ditutup</H3>
        <P>
          Pendaftaran tim ditutup pada <span className="font-bold text-black">{tanggal} WIB</span>.
          {!sudahLogin && " Tim yang sudah terdaftar tetap bisa login seperti biasa."}
        </P>
        <Link
          href={sudahLogin ? "/" : "/auth/login"}
          className="w-full h-[52px] sm:h-[60px] bg-primary-500 rounded-[14px] text-white font-bold flex justify-center items-center"
        >
          {sudahLogin ? "Ke Halaman Utama" : "Login"}
        </Link>
      </div>
    </div>
  );
}
