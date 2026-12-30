import { pendaftaranDitutup } from "@/lib/pendaftaran";
import { getKonfigUmum } from "@/queries/konfigUmum.query";
import LoginForm from "./LoginForm";

export default async function Login() {
  return <LoginForm tampilkanDaftar={!pendaftaranDitutup(await getKonfigUmum())} />;
}
