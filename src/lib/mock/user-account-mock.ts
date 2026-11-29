/**
 * DATA CONTOH (MOCK) MANAJEMEN AKUN — pengganti backend `/admin-accounts` selama AUTH_MOCK=true.
 *
 * Mengubah daftar akun yang SAMA dengan yang dipakai login (auth-mock.ts), dan mencatat
 * setiap perubahan ke log audit (audit-log-mock.ts). NIK akun disalin dari data karyawan;
 * aktif / nonaktif lewat perintah terpisah (mockSetAccountActive), sama seperti backend.
 */
import { checkPassword, needsSubUnit, type UserAccountPayload, type UserAccountResource } from "@/features/akun";
import { USER_ROLE } from "@/features/auth/domain/abilities";
import type { AuditLogChange } from "@/features/log-audit";

import { recordAuditLog, type AuditActor } from "./audit-log-mock";
import { getMockUsers, type MockUser } from "./auth-mock";
import { failure, success, type MockResult } from "./mock-response";
import { getStore } from "./organization-store";

/** Akun contoh -> bentuk yang dikirim ke browser (tanpa kata sandi). */
function toAccountResource(user: MockUser): UserAccountResource {
  const employee = getStore().employees.find((item) => item.id === user.employee_id);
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
  return success("Daftar akun", getMockUsers().map(toAccountResource));
}

/** Pengganti backend `GET /admin-accounts/{id}`. */
export function mockGetAccount(id: string): MockResult<UserAccountResource | null> {
  const user = findUser(id);
  return user ? success("Detail akun", toAccountResource(user)) : failure(404, "Akun tidak ditemukan.");
}

/** Pengganti backend `POST /admin-accounts`. */
export function mockCreateAccount(payload: UserAccountPayload, actor: AuditActor): MockResult<UserAccountResource | null> {
  const errors = validateAccount(payload, null);
  if (errors) return failure(422, "Isian akun belum benar.", errors);

  const users = getMockUsers();
  const user: MockUser = {
    id: Math.max(0, ...users.map((item) => item.id)) + 1,
    employee_id: payload.employee_id,
    password: payload.password,
    is_active: true,
    last_login_at: null,
    created_at: new Date().toISOString(),
    ...accountFields(payload),
  };
  users.push(user);

  recordAuditLog(actor, { action: "dibuat", entity_type: "akun", entity_id: String(user.id), entity_label: user.name });
  return success("Akun berhasil ditambahkan.", toAccountResource(user), 201);
}

/** Pengganti backend `PUT /admin-accounts/{id}`. Kata sandi kosong = tidak diubah. */
export function mockUpdateAccount(
  id: string,
  payload: UserAccountPayload,
  actor: AuditActor,
): MockResult<UserAccountResource | null> {
  const user = findUser(id);
  if (!user) return failure(404, "Akun tidak ditemukan.");

  const errors = validateAccount(payload, user);
  if (errors) return failure(422, "Isian akun belum benar.", errors);

  const before = toAccountResource(user);
  Object.assign(user, accountFields(payload), { employee_id: payload.employee_id });
  if (payload.password) user.password = payload.password;
  const after = toAccountResource(user);

  const changes: AuditLogChange[] = (["name", "email", "nik", "role"] as const)
    .filter((field) => before[field] !== after[field])
    .map((field) => ({ field, old_value: String(before[field]), new_value: String(after[field]) }));
  if (before.sub_unit?.name !== after.sub_unit?.name) {
    changes.push({ field: "sub_unit", old_value: before.sub_unit?.name ?? null, new_value: after.sub_unit?.name ?? null });
  }
  if (payload.password) changes.push({ field: "password", old_value: null, new_value: "(diganti)" });

  recordAuditLog(actor, { action: "diubah", entity_type: "akun", entity_id: id, entity_label: user.name, changes });
  return success("Akun berhasil diperbarui.", after);
}

/**
 * Pengganti backend `POST /admin-accounts/{id}/activate` & `/deactivate`. Akun sendiri dan Admin SDM aktif terakhir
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

/** Pengganti backend `DELETE /admin-accounts/{id}`. Admin SDM aktif terakhir tidak boleh dihapus. */
export function mockDeleteAccount(id: string, actor: AuditActor): MockResult<null> {
  const user = findUser(id);
  if (!user) return failure(404, "Akun tidak ditemukan.");
  if (String(user.id) === actor.id) return failure(422, "Akun sendiri tidak boleh dihapus.");
  if (isLastActiveAdminSdm(user)) return failure(422, "Superadmin aktif terakhir tidak boleh dihapus.");

  const users = getMockUsers();
  users.splice(users.indexOf(user), 1);

  recordAuditLog(actor, { action: "dihapus", entity_type: "akun", entity_id: id, entity_label: user.name });
  return success("Akun berhasil dihapus.", null);
}

/** Isian akun dari payload: nama, email, peran, sub unit, NIK (disalin dari karyawan), plus jabatan & unit untuk tampilan. */
function accountFields(payload: UserAccountPayload): Pick<
  MockUser,
  "nik" | "name" | "email" | "role" | "sub_unit" | "position" | "unit_name"
> {
  const subUnit = needsSubUnit(payload.role) ? getStore().subUnits.find((item) => item.id === payload.sub_unit_id) : undefined;
  const employee = getStore().employees.find((item) => item.id === payload.employee_id);
  return {
    nik: employee?.nik ?? "",
    name: payload.name.trim(),
    email: payload.email.trim(),
    role: payload.role,
    sub_unit: subUnit ? { id: subUnit.id, name: subUnit.name, afdeling_code: subUnit.afdeling_code ?? null } : null,
    position: payload.role,
    unit_name: subUnit?.name ?? "Unit Agrowisata",
  };
}

/** Apakah akun ini Admin SDM aktif yang terakhir? */
function isLastActiveAdminSdm(user: MockUser): boolean {
  const activeAdmins = getMockUsers().filter((item) => item.role === USER_ROLE.adminSdm && item.is_active);
  return user.role === USER_ROLE.adminSdm && user.is_active && activeAdmins.length === 1;
}

/** Pemeriksaan isian (aturan di user-account-rules.ts + aturan yang hanya bisa dicek server). */
function validateAccount(payload: UserAccountPayload, current: MockUser | null): Record<string, string[]> | null {
  const errors: Record<string, string[]> = {};
  const others = getMockUsers().filter((item) => item !== current);

  if (!payload.employee_id) errors.employee_id = ["Pilih Karyawan"];
  else if (others.some((item) => item.employee_id === payload.employee_id)) errors.employee_id = ["Karyawan ini sudah punya akun"];
  if (!payload.name.trim()) errors.name = ["Nama wajib diisi"];
  if (!payload.email.trim()) errors.email = ["Email wajib diisi"];
  else if (others.some((item) => item.email.toLowerCase() === payload.email.trim().toLowerCase())) {
    errors.email = ["Email sudah dipakai akun lain"];
  }
  const employee = getStore().employees.find((item) => item.id === payload.employee_id);
  if (employee?.nik && others.some((item) => item.nik === employee.nik)) {
    errors.employee_id = [`NIK ${employee.nik} sudah dipakai akun lain`];
  }

  if (![USER_ROLE.adminSdm, USER_ROLE.adminSubUnit].includes(payload.role as never)) errors.role = ["Peran tidak dikenal"];
  if (needsSubUnit(payload.role) && !getStore().subUnits.some((item) => item.id === payload.sub_unit_id)) {
    errors.sub_unit_id = ["Sub unit wajib dipilih untuk Admin Sub Unit"];
  } else if (!needsSubUnit(payload.role) && payload.sub_unit_id) {
    errors.sub_unit_id = ["Superadmin tidak terikat subunit; kosongkan subunit"];
  }

  const passwordError = checkPassword(payload.password, current === null);
  if (passwordError) errors.password = [passwordError];

  // Admin SDM aktif terakhir tidak boleh diturunkan perannya.
  if (current && isLastActiveAdminSdm(current) && payload.role !== USER_ROLE.adminSdm) {
    errors.role = ["Ini Superadmin aktif terakhir: perannya tidak boleh diganti"];
  }

  return Object.keys(errors).length > 0 ? errors : null;
}
