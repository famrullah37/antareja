import { wajibAksesHalaman } from "@/lib/wajibAkses";
import { findUserAman } from "@/queries/user.query";
import { resolveUserId } from "@/queries/slug.query";
import { makeSlug, isUuid } from "@/lib/timSlug";
import { notFound, redirect } from "next/navigation";
import UserForm from "./components/Form";

export default async function UserEdit(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  await wajibAksesHalaman("/admin/user/[id]");
  if (params.id === "new") return <UserForm />;

  const id = await resolveUserId(params.id);
  const user = id ? await findUserAman({ id }) : null;
  if (!user) return notFound();

  // URL kanonis = slug; UUID mentah dari link/bookmark lama dirapikan otomatis.
  if (isUuid(params.id)) redirect(`/admin/user/${makeSlug(user.nama, user.id, "user")}`);

  return <UserForm data={user} edit={true} id={user.id} />;
}
