import "server-only";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/next-auth";
import { bolehAksesAdmin, STAFF_HOME } from "@/lib/aksesAdmin";

// Baris pertama setiap halaman /admin. Middleware hanya membaca role dari
// cookie; di sini role diambil ulang dari database, jadi staf yang role-nya
// baru dicabut langsung tidak bisa membuka halaman lamanya.
export async function wajibAksesHalaman(pathname: string) {
  const role = (await getServerSession())?.user?.role;
  if (!role) redirect("/auth/login");
  if (!bolehAksesAdmin(role, pathname)) redirect(STAFF_HOME[role] ?? "/");
}
