"use client";

import { updateProfileUser } from "@/actions/User";
import { useSignOut } from "@/app/components/global/useSignOut";
import { toast } from "sonner";

const ROLE_LABEL: Record<string, string> = {
  USER: "Peserta",
  ADMIN: "Admin",
  SIE_LOMBA: "Sie Lomba",
  SIE_ACARA: "Sie Acara",
  SIE_HUMAS: "Sie Humas",
  JURI: "Juri",
  FOTOGRAFER: "Fotografer",
};

const ROLE_COLORS: Record<string, string> = {
  USER: "bg-blue-100 text-blue-700",
  ADMIN: "bg-purple-100 text-purple-700",
  SIE_LOMBA: "bg-pink-100 text-pink-700",
  SIE_ACARA: "bg-indigo-100 text-indigo-700",
  SIE_HUMAS: "bg-teal-100 text-teal-700",
  JURI: "bg-green-100 text-green-700",
  FOTOGRAFER: "bg-orange-100 text-orange-700",
};

export default function ProfileForm({
  user,
}: {
  user: { id: string; nama: string; email: string; role: string };
}) {
  const { handleSignOut } = useSignOut("/auth/login");

  async function handleSubmit(data: FormData) {
    const toastId = toast.loading("Menyimpan...");
    const result = await updateProfileUser(data);
    if (result.success && result.loginUlang) {
      toast.success("Password diganti. Silakan login ulang.", { id: toastId });
      await handleSignOut();
    } else if (result.success) toast.success("Profil berhasil diperbarui!", { id: toastId });
    else toast.error(result.message || "Gagal menyimpan perubahan", { id: toastId });
  }

  return (
    <div className="flex flex-col gap-6 max-w-lg">
      {/* Role badge */}
      <div className="flex items-center gap-3">
        <span
          className={`px-3 py-1 rounded-full text-sm font-semibold ${ROLE_COLORS[user.role] ?? "bg-neutral-100 text-neutral-600"}`}
        >
          {ROLE_LABEL[user.role] ?? user.role}
        </span>
        <span className="text-gray-400 text-sm">{user.email}</span>
      </div>

      <form action={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-neutral-700">Nama Lengkap</label>
          <input
            name="nama"
            type="text"
            defaultValue={user.nama}
            required
            className="border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-neutral-700">Email</label>
          <input
            type="email"
            value={user.email}
            disabled
            className="border border-neutral-100 rounded-lg px-3 py-2 text-sm bg-neutral-50 text-gray-400 cursor-not-allowed"
          />
          <p className="text-xs text-gray-400">Email tidak dapat diubah.</p>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-neutral-700">
            Password Lama <span className="text-gray-400 font-normal">(wajib jika mengganti password)</span>
          </label>
          <input
            name="passwordLama"
            type="password"
            autoComplete="current-password"
            placeholder="Masukkan password saat ini"
            className="border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-neutral-700">
            Password Baru <span className="text-gray-400 font-normal">(kosongkan jika tidak ingin ubah)</span>
          </label>
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Masukkan password baru"
            className="border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-lg px-6 py-2.5 text-sm transition-colors"
          >
            Simpan Perubahan
          </button>
        </div>
      </form>
    </div>
  );
}
