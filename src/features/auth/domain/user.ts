/** Data user persis seperti yang dikirim backend (nama field snake_case). */
export interface UserResource {
  /** UUID akun */
  id: string;
  /** Disalin dari data karyawan; null = karyawan tanpa NIK */
  nik: string | null;
  name: string;
  email: string;
  position: string;
  unit_name: string;
  // --- RBAC (lihat abilities.ts) ---------------------------------------------

  /** Peran, mis. "Admin SDM" / "Admin Sub Unit" */
  role: string;
  /** Sub unit yang dikelola Admin Sub Unit. null = semua (Admin SDM). */
  sub_unit: { id: string; name: string; afdeling_code: string | null } | null;
  /** Kemampuan user, mis. ["dashboard.lihat", "absensi.kelola"] */
  abilities: string[];
}

/** Isian yang dikirim browser ke route handler POST /api/auth/login. */
export interface LoginPayload {
  /** NIK atau email */
  login: string;
  password: string;
  /** true = sesi diingat lebih lama */
  rememberMe: boolean;
}

/** Isi `data` dari respons login backend. */
export interface LoginResponse {
  token: string;
  user: UserResource;
}
