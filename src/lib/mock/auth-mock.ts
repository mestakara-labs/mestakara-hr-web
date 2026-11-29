/**
 * DATA CONTOH (MOCK) UNTUK LOGIN — SEMENTARA, SELAMA BACKEND BELUM SIAP.
 *
 * Aktif kalau `.env.local` berisi AUTH_MOCK=true. Route handler di
 * src/app/api/auth/** memanggil fungsi di file ini sebagai pengganti backend.
 *
 * Setiap fungsi mengembalikan `{ status, body }` dengan bentuk yang SAMA
 * seperti `callBackend()` di @/lib/api-client. Jadi saat backend Laravel siap,
 * cukup ubah AUTH_MOCK=false — kode lain tidak perlu diubah.
 *
 * Akun contoh (bisa login dengan NIK atau email). Daftar ini juga yang dikelola menu
 * Manajemen Akun (user-account-mock.ts), jadi akun baru dari menu itu langsung bisa login.
 *
 *   NIK        Email                            Kata sandi       Peran
 *   10928374   admin.sdm@agrowisata.test        Mestakara#2026   Admin SDM (super admin)
 *   10928375   staf.sdm@agrowisata.test         Mestakara#2026   Admin SDM
 *   10928376   admin.gunungmas@agrowisata.test  Mestakara#2026   Admin Sub Unit (Agrowisata Gunung Mas)
 */
import { ABILITY, ALL_ABILITIES, USER_ROLE, type Ability } from "@/features/auth/domain/abilities";
import type { ApiResponse } from "@/types/api/response";
import type { LoginResponse, UserResource } from "@/features/auth/domain/user";

/** Apakah aplikasi sedang memakai data contoh? */
export function isMockMode(): boolean {
  return process.env.AUTH_MOCK === "true";
}

/**
 * MATRIKS PERAN -> KEMAMPUAN, pengganti matriks di backend (Bagian B kontrak).
 * Front end sendiri tidak memakai matriks ini; ia hanya membaca `abilities` dari respons login / me.
 */
const ROLE_ABILITIES: Record<string, Ability[]> = {
  [USER_ROLE.adminSdm]: ALL_ABILITIES,
  [USER_ROLE.adminSubUnit]: [
    ABILITY.dashboardView,
    ABILITY.analyticsView,
    ABILITY.employeeView,
    ABILITY.employeeEditPersonal,
    ABILITY.attendanceManage,
    ABILITY.overtimeManage,
    ABILITY.scheduleManage,
    ABILITY.workGroupManage,
    ABILITY.masterView,
    ABILITY.mobileAccountView,
    ABILITY.mobileAccountAssist,
    ABILITY.flaggedAttendanceReview,
    ABILITY.attendanceRecapView,
    ABILITY.manualAttendanceManage,
    ABILITY.overtimeRecap,
  ],
};

/** Satu akun contoh, lengkap dengan kata sandinya (tidak pernah dikirim ke browser). */
export interface MockUser {
  id: number;
  /** Karyawan pemilik akun. null = belum ditautkan. */
  employee_id: string | null;
  nik: string;
  name: string;
  email: string;
  position: string;
  unit_name: string;
  role: string;
  sub_unit: { id: string; name: string; afdeling_code: string | null } | null;
  is_active: boolean;
  /** Waktu dinonaktifkan (ISO); kosong = aktif */
  deactivated_at?: string | null;
  last_login_at: string | null;
  created_at: string;
  password: string;
}

const SEED_USERS: MockUser[] = [
  {
    id: 1,
    employee_id: null,
    nik: "10928374",
    name: "Superadmin",
    email: "admin.sdm@agrowisata.test",
    position: "Administrator SDM",
    unit_name: "Unit Agrowisata",
    role: USER_ROLE.adminSdm,
    sub_unit: null,
    is_active: true,
    last_login_at: null,
    created_at: "2026-10-01T08:00:00+07:00",
    password: "Mestakara#2026",
  },
  {
    id: 2,
    employee_id: null,
    nik: "10928375",
    name: "Staf SDM",
    email: "staf.sdm@agrowisata.test",
    position: "Staf SDM",
    unit_name: "Unit Agrowisata",
    role: USER_ROLE.adminSdm,
    sub_unit: null,
    is_active: true,
    last_login_at: null,
    created_at: "2026-10-01T08:00:00+07:00",
    password: "Mestakara#2026",
  },
  {
    id: 3,
    employee_id: null,
    nik: "10928376",
    name: "Admin Gunung Mas",
    email: "admin.gunungmas@agrowisata.test",
    position: USER_ROLE.adminSubUnit,
    unit_name: "Agrowisata Gunung Mas",
    role: USER_ROLE.adminSubUnit,
    // Sama dengan SUB_UNIT_IDS.gunungMas di data contoh organisasi.
    sub_unit: { id: "agrowisata-gunung-mas", name: "Agrowisata Gunung Mas", afdeling_code: "AFD03" },
    is_active: true,
    last_login_at: null,
    created_at: "2026-11-17T08:00:00+07:00",
    password: "Mestakara#2026",
  },
];

/** Disimpan di globalThis supaya tidak ter-reset setiap kali file dimuat ulang saat development. */
const globalForMock = globalThis as typeof globalThis & { mockUsers?: MockUser[] };

/** Semua akun contoh (bisa diubah lewat Manajemen Akun). */
export function getMockUsers(): MockUser[] {
  globalForMock.mockUsers ??= structuredClone(SEED_USERS);
  return globalForMock.mockUsers;
}

/** Token contoh berbentuk "mock-token-<id user>", mis. "mock-token-1". */
const TOKEN_PREFIX = "mock-token-";

/** Buang kata sandi sebelum data user dikirim keluar, dan tambahkan kemampuan menurut perannya. */
function toUserResource(user: MockUser): UserResource {
  return {
    id: String(user.id),
    nik: user.nik || null,
    name: user.name,
    email: user.email,
    position: user.position,
    unit_name: user.unit_name,
    role: user.role,
    sub_unit: user.sub_unit,
    abilities: ROLE_ABILITIES[user.role] ?? [],
  };
}

/** Pengganti backend `POST /login`. `login` boleh berisi NIK atau email. Akun nonaktif ditolak. */
export function mockLogin(
  login: string,
  password: string,
): { status: number; body: ApiResponse<LoginResponse | null> } {
  const user = getMockUsers().find(
    (item) =>
      (item.nik === login || item.email.toLowerCase() === login.toLowerCase()) &&
      item.password === password,
  );

  if (!user) {
    return {
      status: 401,
      body: { success: false, message: "NIK/Email atau kata sandi salah.", data: null },
    };
  }
  if (!user.is_active) {
    return {
      status: 403,
      body: { success: false, message: "Akun ini sudah dinonaktifkan. Hubungi Superadmin.", data: null },
    };
  }

  user.last_login_at = new Date().toISOString();
  return {
    status: 200,
    body: {
      success: true,
      message: "Login berhasil",
      data: { token: `${TOKEN_PREFIX}${user.id}`, user: toUserResource(user) },
    },
  };
}

/** Pengganti backend `GET /me`: cari user pemilik token (akun nonaktif dianggap tidak login). */
export function mockGetUser(
  token: string | undefined,
): { status: number; body: ApiResponse<UserResource | null> } {
  const userId = Number(token?.replace(TOKEN_PREFIX, ""));
  const user = getMockUsers().find((item) => item.id === userId && item.is_active);

  if (!token || !user) {
    return {
      status: 401,
      body: { success: false, message: "Sesi tidak valid, silakan login kembali.", data: null },
    };
  }

  return {
    status: 200,
    body: { success: true, message: "Data user", data: toUserResource(user) },
  };
}
