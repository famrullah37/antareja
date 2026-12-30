import { sidikPassword, validateHash } from "@/lib/hash";
import { findUser, findUserByEmail } from "@/queries/user.query"; // prisma query user
import { catatLogLogin, catatLogLoginGagal } from "@/lib/activityLog";
import { batasiAksi, catatLoginGagal, ipKlien, loginDiblokir, resetLoginGagal } from "@/lib/rateLimit";
import { SESI_IDLE_MENIT } from "@/lib/sesi";
import { Role } from "@prisma/client";
import {
  getServerSession as nextAuthGetServerSession,
  type AuthOptions,
  type DefaultSession,
} from "next-auth";
import type { DefaultJWT } from "next-auth/jwt";
import CredentialsProvider from "next-auth/providers/credentials";

// -----------------
// 🔹 Type Augmentation
// -----------------
declare module "next-auth" {
  interface Session {
    user?: {
      id: string;
      role: Role;
      nama: string;
      email: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    id: string;
    role: Role;
    nama: string;
    email: string;
    sidikPw?: string;
  }
}

// -----------------
// 🔹 NextAuth Options
// -----------------
export const authOptions: AuthOptions = {
  theme: {
    colorScheme: "light",
    brandColor: "#E04E4E",
    logo: "/",
  },
  session: {
    strategy: "jwt",
    // Dulu 30 hari: auto-logout idle cuma di klien, jadi cookie lama tetap
    // diterima server (tab baru langsung ke /admin, server action, localStorage
    // diblokir, halaman dari cache tombol Back). Sekarang server ikut menegakkan
    // batas idle — lihat src/lib/sesi.ts.
    maxAge: SESI_IDLE_MENIT * 60,
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "user@example.com" },
        password: { label: "Password", type: "password", placeholder: "********" },
      },
      async authorize(credentials) {
          if (!credentials?.email || !credentials.password) return null;
          if (await loginDiblokir(credentials.email)) return null;
          // Selain per email, batasi per IP — mencegah satu sumber mencoba banyak email sekaligus.
          if (await batasiAksi("login", 100, 15 * 60 * 1000)) return null;

          const user = await findUserByEmail(credentials.email);
          if (!user) {
            await catatLoginGagal(credentials.email);
            await catatLogLoginGagal(credentials.email, await ipKlien(), null);
            return null;
          }

          const isValidPassword = validateHash(credentials.password, user.password);
          if (!isValidPassword) {
            await catatLoginGagal(credentials.email);
            await catatLogLoginGagal(credentials.email, await ipKlien(), user);
            return null;
          }
          await resetLoginGagal(credentials.email);

          if (!user.verified) return null;

          // Fire-and-forget: gagal mencatat log tidak boleh menggagalkan login.
          catatLogLogin({ id: user.id, nama: user.nama, role: user.role }).catch(() => {});

          return {
            id: user.id,
            role: user.role,
            nama: user.nama,
            email: user.email,
            sidikPw: sidikPassword(user.password),
          };
      },
    }),
  ],
  pages: {
    signIn: "/auth/login",
  },
  callbacks: {
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      if (new URL(url).origin === baseUrl) return url;
      return baseUrl;
    },
    async signIn() {
      return true;
    },
    async jwt({ token, user }) {
      // inject data saat login pertama kali
      if (user) {
        token.id = (user as any).id;
        token.role = (user as any).role;
        token.nama = (user as any).nama;
        token.email = user.email!;
        token.sidikPw = (user as any).sidikPw;
        return token;
      }
      // Role disimpan di JWT (berlaku 30 hari), jadi kalau admin mengubah role
      // user, token lama masih membawa role lama. Ambil ulang dari DB supaya
      // perubahan role langsung berlaku tanpa harus logout-login.
      if (token.id) {
        let fresh;
        try {
          fresh = await findUser({ id: token.id as string });
        } catch {
          return token; // DB sedang bermasalah: pakai token lama, jangan logout-kan semua orang
        }
        // Melempar error = next-auth menganggap tidak ada sesi & menghapus cookie-nya.
        // JANGAN kembalikan token kosong: sesi tanpa id lolos dari cek "sudah login",
        // dan query Prisma dengan userId undefined berarti TANPA filter pemilik.
        if (!fresh) throw new Error("Sesi dicabut: akun sudah dihapus");
        // Password sudah diganti/direset sejak sesi ini dibuat: cabut sesinya, supaya
        // pemegang cookie lama ikut keluar. Token sebelum fitur ini belum punya sidik.
        const sidik = sidikPassword(fresh.password);
        if (token.sidikPw && token.sidikPw !== sidik) throw new Error("Sesi dicabut: password sudah diganti");
        token.sidikPw = sidik;
        token.role = fresh.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
        session.user.nama = token.nama as string;
        session.user.email = token.email as string;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

// helper buat server — sesi tanpa id pengguna dianggap belum login.
export const getServerSession = async () => {
  const session = await nextAuthGetServerSession(authOptions);
  return session?.user?.id ? session : null;
};
