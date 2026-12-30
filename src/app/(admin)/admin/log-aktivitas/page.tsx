export const dynamic = "force-dynamic";
import { wajibAksesHalaman } from "@/lib/wajibAkses";
import { getActivityLogs } from "@/queries/activityLog.query";
import { H1 } from "@/app/components/global/Text";
import LogAktivitasTabel from "./LogAktivitasTabel";

const teks = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim().slice(0, 100) : "");

export default async function LogAktivitasPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await wajibAksesHalaman("/admin/log-aktivitas");
  const sp = await props.searchParams;
  const filter = { q: teks(sp.q), aksi: teks(sp.aksi), role: teks(sp.role), dari: teks(sp.dari), sampai: teks(sp.sampai) };
  const hasil = await getActivityLogs(filter, parseInt(teks(sp.hal)) || 1);

  return (
    <div className="flex flex-col gap-8">
      <H1>Log Aktivitas</H1>
      <LogAktivitasTabel {...hasil} filter={filter} />
    </div>
  );
}
