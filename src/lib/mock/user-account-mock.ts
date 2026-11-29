/**
 * DATA CONTOH (MOCK) MANAJEMEN ROLE — pengganti backend `/admin-accounts` selama AUTH_MOCK=true.
 *
 * Mengubah daftar akun yang SAMA dengan yang dipakai login (auth-mock.ts), dan mencatat
 * setiap perubahan ke log audit (audit-log-mock.ts). Nama, email, dan NIK akun disalin dari data karyawan;
 * aktif / nonaktif lewat perintah terpisah (mockSetAccountActive), sama seperti backend.
 *
 * Akun baru di mock memakai kata sandi contoh "Mestakara#2026" (backend: kata sandi akun mobile karyawan).
 * Cakupan data Admin Sub Unit di mock lain MASIH per subunit; penyaringan per daftar dikelola dikerjakan backend.
 */
import {
  countManaged,
  defaultManagedIds,
  needsSubUnit,
  NO_MOBILE_ACCOUNT_MESSAGE,
  type AccountEmployeeOption,
  type CreateUserAccountPayload,
  type UpdateUserAccountPayload,
  type UserAccountResource,
} from "@/features/akun";
import { USER_ROLE } from "@/features/auth/domain/abilities";
import type { AuditLogChange } from "@/features/log-audit";
import { EMPLOYEE_ACTIVE_STATUS } from "@/features/penambahan/domain/activation-rules";

import { recordAuditLog, type AuditActor } from "./audit-log-mock";
import { getMockUsers, type MockUser } from "./auth-mock";
import { toEmployeeIdentity } from "./employee-identity-mock";
import { mobileAccountOf } from "./mobile/account-mock";
import { failure, success, type MockResult } from "./mock-response";
import { getEmployeeActiveStatus, getStore, toEmployeeProfileResource } from "./organization-store";

/** Kata sandi contoh untuk akun baru di mock. */
const MOCK_PASSWORD = "Mestakara#2026";

/** Daftar karyawan dikelola per id akun (disimpan di globalThis supaya bertahan saat hot reload). */
const globalForMock = globalThis as typeof globalThis & { mockManagedEmployees?: Map<string, string[]> };

function managedStore(): Map<string, string[]> {
  globalForMock.mockManagedEmployees ??= new Map();
  return globalForMock.mockManagedEmployees;
}

/** Semua karyawan aktif sebagai pilihan (GET /admin-accounts/employee-options). */
function employeeOptions(): AccountEmployeeOption[] {
  const users = getMockUsers();
  return getStore()
    .employees.filter((employee) => getEmployeeActiveStatus(employee.id) === EMPLOYEE_ACTIVE_STATUS.active)
    .flatMap((employee) => {
      const identity = toEmployeeIdentity(employee.id);
      if (!identity) return [];
      const mobile = mobileAccountOf(employee.id);
      const adminAccount = users.find((user) => user.employee_id === employee.id);
      return [
        {
          employee: identity,
          email: employee.email ?? null,
          brm_level: brmText(toEmployeeProfileResource(employee).position?.brm_level ?? null),
          has_mobile_account: mobile !== null && mobile.status !== "inactive",
          admin_account_id: adminAccount ? String(adminAccount.id) : null,
        },
      ];
    });
}

/** Level BRM angka -> teks seperti backend: 3 -> "BRM 3". */
function brmText(level: number | null): string | null {
  return level === null ? null : `BRM ${level}`;
}

/**
 * Id karyawan dikelola satu akun Admin Sub Unit. Akun lama yang belum punya daftar = kosong (backend tidak mengisi
 * otomatis; Superadmin mencentang manual). Karyawan yang sudah nonaktif dibuang (aturan backend).
 */
function managedIdsOf(user: MockUser, options: AccountEmployeeOption[] = employeeOptions()): string[] {
  if (!needsSubUnit(user.role) || !user.sub_unit) return [];
  const store = managedStore();
  const key = String(user.id);
  if (!store.has(key)) store.set(key, []);
  const activeIds = new Set(options.map((option) => option.employee.id));
  const ids = store.get(key)!.filter((employeeId) => activeIds.has(employeeId));
  store.set(key, ids);
  return ids;
}

/** Akun contoh -> bentuk yang dikirim ke browser (tanpa kata sandi). */
function toAccountResource(user: MockUser, options: AccountEmployeeOption[] = employeeOptions()): UserAccountResource {
  const employee = getStore().employees.find((item) => item.id === user.employee_id);
  const isAdmin = needsSubUnit(user.role) && user.sub_unit !== null;
  return {
    id: String(user.id),
    employee: employee
      ? { id: employee.id, name: employee.name, registration_number: employee.registration_number ?? null }
      : null,
    nik: user.nik || null,
    name: user.name,
    email: user.email,
    role: user.role,
    sub_unit: user.sub_unit,
    managed_employees: isAdmin ? countManaged(managedIdsOf(user, options), options, user.sub_unit!.id) : null,
    is_active: user.is_active,
    deactivated_at: user.deactivated_at ?? null,
    last_login_at: user.last_login_at,
    created_at: user.created_at,
  };
}

function findUser(id: string): MockUser | undefined {
  return getMockUsers().find((item) => String(item.id) === id);
}

/** Pengganti backend `GET /admin-accounts`. */
export function mockListAccounts(): MockResult<UserAccountResource[]> {
  const options = employeeOptions();
  return success("Daftar akun", getMockUsers().map((user) => toAccountResource(user, options)));
}

/** Pengganti backend `GET /admin-accounts/{id}`. */
export function mockGetAccount(id: string): MockResult<UserAccountResource | null> {
  const user = findUser(id);
  return user ? success("Detail akun", toAccountResource(user)) : failure(404, "Akun tidak ditemukan.");
}

/** Pengganti backend `GET /admin-accounts/employee-options`. */
export function mockListAccountEmployeeOptions(): MockResult<{ items: AccountEmployeeOption[] }> {
  return success("Pilihan karyawan", { items: employeeOptions() });
}

/** Pengganti backend `GET /admin-accounts/{id}/managed-employees`. */
export function mockGetManagedEmployees(id: string): MockResult<{ employee_ids: string[] } | null> {
  const user = findUser(id);
  if (!user) return failure(404, "Akun tidak ditemukan.");
  if (!needsSubUnit(user.role)) return failure(422, "Superadmin mengelola semua karyawan.");
  return success("Karyawan yang dikelola", { employee_ids: managedIdsOf(user) });
}

/** Pengganti backend `PUT /admin-accounts/{id}/managed-employees`. */
export function mockSetManagedEmployees(
  id: string,
  employeeIds: string[],
  actor: AuditActor,
): MockResult<UserAccountResource | null> {
  const user = findUser(id);
  if (!user) return failure(404, "Akun tidak ditemukan.");
  if (!needsSubUnit(user.role)) return failure(422, "Superadmin mengelola semua karyawan.");

  const error = managedIdsError(employeeIds);
  if (error) return failure(422, error, { employee_ids: [error] });

  const before = managedIdsOf(user).length;
  managedStore().set(String(user.id), [...new Set(employeeIds)]);
  recordAuditLog(actor, {
    action: "diubah",
    entity_type: "akun",
    entity_id: id,
    entity_label: user.name,
    changes: [{ field: "managed_employees", old_value: `${before} karyawan`, new_value: `${employeeIds.length} karyawan` }],
  });
  return success("Karyawan yang dikelola berhasil disimpan.", toAccountResource(user));
}

/** Pengganti backend `POST /admin-accounts`. */
export function mockCreateAccount(payload: CreateUserAccountPayload, actor: AuditActor): MockResult<UserAccountResource | null> {
  const errors = validateAccount(payload, null);
  if (errors) return failure(422, "Isian akun belum benar.", errors);

  const users = getMockUsers();
  const user: MockUser = {
    id: Math.max(0, ...users.map((item) => item.id)) + 1,
    employee_id: payload.employee_id,
    password: MOCK_PASSWORD,
    is_active: true,
    last_login_at: null,
    created_at: new Date().toISOString(),
    ...accountFields(payload.employee_id, payload.role, payload.sub_unit_id),
  };
  users.push(user);
  if (needsSubUnit(user.role)) managedStore().set(String(user.id), [...new Set(payload.managed_employee_ids)]);

  recordAuditLog(actor, { action: "dibuat", entity_type: "akun", entity_id: String(user.id), entity_label: user.name });
  return success("Akun berhasil ditambahkan.", toAccountResource(user), 201);
}

/**
 * Pengganti backend `PUT /admin-accounts/{id}`. Mengganti subunit tidak mengubah daftar dikelola;
 * menjadi Superadmin = daftar dihapus; Superadmin menjadi Admin Sub Unit = daftar diisi bawaan subunit baru.
 */
export function mockUpdateAccount(
  id: string,
  payload: UpdateUserAccountPayload,
  actor: AuditActor,
): MockResult<UserAccountResource | null> {
  const user = findUser(id);
  if (!user) return failure(404, "Akun tidak ditemukan.");

  const errors = validateRoleAndSubUnit(payload.role, payload.sub_unit_id);
  if (isLastActiveAdminSdm(user) && payload.role !== USER_ROLE.adminSdm) {
    errors.role = ["Ini Superadmin aktif terakhir: perannya tidak boleh diganti"];
  }
  if (Object.keys(errors).length > 0) return failure(422, "Isian akun belum benar.", errors);

  const before = toAccountResource(user);
  const wasAdmin = needsSubUnit(user.role);
  Object.assign(user, accountFields(user.employee_id, payload.role, payload.sub_unit_id, user));
  if (!needsSubUnit(user.role)) managedStore().delete(String(user.id));
  else if (!wasAdmin) managedStore().set(String(user.id), defaultManagedIds(employeeOptions(), payload.sub_unit_id));
  const after = toAccountResource(user);

  const changes: AuditLogChange[] = [];
  if (before.role !== after.role) changes.push({ field: "role", old_value: before.role, new_value: after.role });
  if (before.sub_unit?.name !== after.sub_unit?.name) {
    changes.push({ field: "sub_unit", old_value: before.sub_unit?.name ?? null, new_value: after.sub_unit?.name ?? null });
  }

  recordAuditLog(actor, { action: "diubah", entity_type: "akun", entity_id: id, entity_label: user.name, changes });
  return success("Akun berhasil diperbarui.", after);
}

/**
 * Pengganti backend `POST /admin-accounts/{id}/activate` & `/deactivate`. Akun sendiri dan Superadmin aktif terakhir
 * tidak boleh dinonaktifkan (422).
 */
export function mockSetAccountActive(
  id: string,
  active: boolean,
  actor: AuditActor,
): MockResult<UserAccountResource | null> {
  const user = findUser(id);
  if (!user) return failure(404, "Akun tidak ditemukan.");
  if (!active && String(user.id) === actor.id) return failure(422, "Akun sendiri tidak boleh dinonaktifkan.");
  if (!active && isLastActiveAdminSdm(user)) return failure(422, "Superadmin aktif terakhir tidak boleh dinonaktifkan.");

  if (user.is_active !== active) {
    user.is_active = active;
    user.deactivated_at = active ? null : new Date().toISOString();
    recordAuditLog(actor, {
      action: "diubah",
      entity_type: "akun",
      entity_id: id,
      entity_label: user.name,
      changes: [{ field: "is_active", old_value: String(!active), new_value: String(active) }],
    });
  }
  return success(active ? "Akun berhasil diaktifkan." : "Akun berhasil dinonaktifkan.", toAccountResource(user));
}

/** Pengganti backend `DELETE /admin-accounts/{id}`. Superadmin aktif terakhir tidak boleh dihapus. Data karyawan tetap. */
export function mockDeleteAccount(id: string, actor: AuditActor): MockResult<null> {
  const user = findUser(id);
  if (!user) return failure(404, "Akun tidak ditemukan.");
  if (String(user.id) === actor.id) return failure(422, "Akun sendiri tidak boleh dihapus.");
  if (isLastActiveAdminSdm(user)) return failure(422, "Superadmin aktif terakhir tidak boleh dihapus.");

  const users = getMockUsers();
  users.splice(users.indexOf(user), 1);
  managedStore().delete(id);

  recordAuditLog(actor, { action: "dihapus", entity_type: "akun", entity_id: id, entity_label: user.name });
  return success("Akun berhasil dihapus.", null);
}

/**
 * Isian akun: nama, email, NIK disalin dari karyawan (akun contoh tanpa karyawan memakai data lamanya),
 * peran, subunit, plus jabatan & unit untuk tampilan.
 */
function accountFields(
  employeeId: string | null,
  role: string,
  subUnitId: string,
  current?: MockUser,
): Pick<MockUser, "nik" | "name" | "email" | "role" | "sub_unit" | "position" | "unit_name"> {
  const subUnit = needsSubUnit(role) ? getStore().subUnits.find((item) => item.id === subUnitId) : undefined;
  const employee = getStore().employees.find((item) => item.id === employeeId);
  return {
    nik: employee?.nik ?? current?.nik ?? "",
    name: employee?.name ?? current?.name ?? "",
    email: employee?.email || current?.email || "",
    role,
    sub_unit: subUnit ? { id: subUnit.id, name: subUnit.name, afdeling_code: subUnit.afdeling_code ?? null } : null,
    position: role,
    unit_name: subUnit?.name ?? "Unit Agrowisata",
  };
}

/** Apakah akun ini Superadmin aktif yang terakhir? */
function isLastActiveAdminSdm(user: MockUser): boolean {
  const activeAdmins = getMockUsers().filter((item) => item.role === USER_ROLE.adminSdm && item.is_active);
  return user.role === USER_ROLE.adminSdm && user.is_active && activeAdmins.length === 1;
}

/** Aturan peran & subunit (dipakai tambah dan ubah). */
function validateRoleAndSubUnit(role: string, subUnitId: string): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  if (![USER_ROLE.adminSdm, USER_ROLE.adminSubUnit].includes(role as never)) errors.role = ["Peran tidak dikenal"];
  if (needsSubUnit(role) && !getStore().subUnits.some((item) => item.id === subUnitId)) {
    errors.sub_unit_id = ["Sub unit wajib dipilih untuk Admin Sub Unit"];
  }
  return errors;
}

/** Pesan error daftar dikelola, atau null kalau benar: minimal 1, hanya karyawan aktif. */
function managedIdsError(employeeIds: string[]): string | null {
  if (employeeIds.length === 0) return "Pilih minimal satu karyawan yang dikelola.";
  const activeIds = new Set(employeeOptions().map((option) => option.employee.id));
  return employeeIds.every((employeeId) => activeIds.has(employeeId)) ? null : "Hanya karyawan aktif yang bisa dikelola.";
}

/** Pemeriksaan akun baru (aturan di user-account-rules.ts + aturan yang hanya bisa dicek server). */
function validateAccount(payload: CreateUserAccountPayload, current: MockUser | null): Record<string, string[]> | null {
  const errors = validateRoleAndSubUnit(payload.role, payload.sub_unit_id);
  const others = getMockUsers().filter((item) => item !== current);
  const option = employeeOptions().find((item) => item.employee.id === payload.employee_id);

  if (!payload.employee_id) errors.employee_id = ["Pilih Karyawan"];
  else if (!option) errors.employee_id = ["Karyawan tidak ditemukan atau tidak aktif."];
  else if (others.some((item) => item.employee_id === payload.employee_id)) errors.employee_id = ["Karyawan ini sudah punya akun"];
  else if (!option.has_mobile_account) errors.employee_id = [NO_MOBILE_ACCOUNT_MESSAGE];

  if (needsSubUnit(payload.role)) {
    const error = managedIdsError(payload.managed_employee_ids ?? []);
    if (error) errors.managed_employee_ids = [error];
  }

  return Object.keys(errors).length > 0 ? errors : null;
}
