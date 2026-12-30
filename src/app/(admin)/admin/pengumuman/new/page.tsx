import { wajibAksesHalaman } from "@/lib/wajibAkses";
import UserForm from "./components/Form";

export default async function CreatePengumuman() {
  await wajibAksesHalaman("/admin/pengumuman/new");
  return <UserForm />;
}
