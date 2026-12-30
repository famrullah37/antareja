import { compareSync, hashSync } from "bcrypt";
import { createHash } from "crypto";

export function validateHash(value: string, hash: string) {
  return compareSync(value, hash);
}

export function generateHash(value: string) {
  const saltOrRounds = 12;
  return hashSync(value, saltOrRounds);
}

// Penanda versi password untuk token sesi: berubah tiap password diganti,
// sehingga sesi yang dibuat dengan password lama bisa ditolak.
export function sidikPassword(hash: string) {
  return createHash("sha256").update(hash).digest("hex").slice(0, 16);
}
