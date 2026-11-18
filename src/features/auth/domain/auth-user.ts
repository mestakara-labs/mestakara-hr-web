import type { Ability } from "./abilities";
import type { UserResource } from "./user";

/**
 * User yang dipakai di seluruh UI.
 * Nama field memakai camelCase supaya seragam dengan kode TypeScript lainnya.
 */
export interface AuthUser {
  id: string;
  /** null = karyawan pemilik akun tidak punya NIK */
  nik: string | null;
  name: string;
  email: string;
  /** Jabatan, mis. "Staf SDM" */
  position: string;
  /** Unit tempat user bertugas, mis. "Unit Agrowisata" */
  unitName: string;
  /** Peran, mis. "Admin SDM" atau "Admin Sub Unit" (lihat USER_ROLE) */
  role: string;
  /** Sub unit yang dikelola (Admin Sub Unit). null = semua sub unit (Admin SDM). */
  subUnit: { id: string; name: string; afdelingCode: string | null } | null;
  /** Kemampuan dari backend, mis. ["absensi.kelola", ...]. Tanyakan lewat can(). */
  abilities: string[];
}

/**
 * Ubah data user dari backend (snake_case) menjadi AuthUser (camelCase).
 * Tanpa `abilities` = tidak boleh apa pun (aman bila backend tidak mengirimnya).
 */
export function toAuthUser(user: UserResource): AuthUser {
  return {
    id: user.id,
    nik: user.nik,
    name: user.name,
    email: user.email,
    position: user.position,
    unitName: user.unit_name,
    role: user.role,
    subUnit: user.sub_unit
      ? { id: user.sub_unit.id, name: user.sub_unit.name, afdelingCode: user.sub_unit.afdeling_code }
      : null,
    abilities: user.abilities ?? [],
  };
}

/** Apakah user ini boleh melakukan `ability`? null (belum login) = tidak boleh. */
export function can(user: AuthUser | null, ability: Ability): boolean {
  return user !== null && user.abilities.includes(ability);
}

/** Apakah user ini boleh melakukan SALAH SATU dari `abilities`? Dipakai mis. menu induk. */
export function canAny(user: AuthUser | null, abilities: Ability[]): boolean {
  return abilities.some((ability) => can(user, ability));
}

/**
 * Sub unit yang DIKUNCI untuk user ini: id sub unit Admin Sub Unit, atau null (Admin SDM, bebas memilih).
 * Dipakai untuk mengunci filter / pilihan sub unit di tampilan. Penyaringan sebenarnya tetap di server.
 */
export function lockedSubUnitId(user: AuthUser | null): string | null {
  return user?.subUnit?.id ?? null;
}
