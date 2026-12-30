export const dynamic = "force-dynamic";
import { getKonfigUmum } from "@/queries/konfigUmum.query";
import { pendaftaranDitutup } from "@/lib/pendaftaran";
import PendaftaranDitutup from "@/app/(main)/components/PendaftaranDitutup";
import RegisterForm from "./RegisterForm";

export default async function Register() {
  const konfig = await getKonfigUmum();
  if (pendaftaranDitutup(konfig)) return <PendaftaranDitutup deadline={konfig.pendaftaranDeadline!} />;
  return <RegisterForm />;
}
