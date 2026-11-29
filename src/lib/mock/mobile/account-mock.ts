/**
 * Pengganti backend AKUN & PERANGKAT (route handler src/app/api/mobile-accounts/**) selama AUTH_MOCK=true.
 *
 *   GET  /mobile-accounts                      satu baris per karyawan aktif
 *   GET  /mobile-accounts/summary
 *   GET  /mobile-accounts/{user}               detail akun
 *   POST /mobile-accounts                      buat akun
 *   POST /mobile-accounts/bulk                 buat akun massal (kata sandi acak, dikirim sekali)
 *   PUT  /mobile-accounts/{user}               ubah username
 *   POST /mobile-accounts/{user}/reset-password | unbind-device | revoke-tokens
 *
 * Aktif/nonaktif memakai /admin-accounts/{id}/activate|deactivate -> mockSetMobileAccountActive (dipanggil route users).
 */
import type {
  BulkCreateResult,
  CreateMobileAccountPayload,
  DeviceActionResult,
  MobileAccountDetail,
  MobileAccountHistoryItem,
  MobileAccountRow,
  MobileAccountStatus,
  MobileAccountSummary,
} from "@/features/akun-mobile/domain/mobile-account";
import { CASUAL_STATUS, usernameError } from "@/features/akun-mobile/domain/mobile-account-rules";
import { EMPLOYEE_ACTIVE_STATUS } from "@/features/penambahan/domain/activation-rules";

import { recordAuditLog, type AuditActor } from "../audit-log-mock";
import { toEmployeeIdentity, workGroupOf } from "../employee-identity-mock";
import { failure, success, type MockResult } from "../mock-response";
import { createId, getActiveAssignments, getEmployeeActiveStatus, getStore } from "../organization-store";
import { getLocationStore } from "./location-store";

interface AccountRecord {
  id: string;
  employee_id: string;
  username: string | null;
  status: MobileAccountStatus;
  last_login_at: string | null;
  device: { name: string; platform: string; os_version: string; app_version: string; device_id: string; bound_at: string; last_seen_at: string } | null;
  last_unbound: { device_name: string; unbound_at: string } | null;
  pending: { count: number; reported_at: string } | null;
  history: MobileAccountHistoryItem[];
}

const globalForMock = globalThis as typeof globalThis & { mockMobileAccounts?: AccountRecord[] };

const PHONES = ["Samsung Galaxy A15", "Xiaomi Redmi 13C", "OPPO A58", "Vivo Y17s", "Samsung Galaxy A05", "Realme C53"];

function daysAgo(days: number, hour = 7): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 10 + (days % 40), 0, 0);
  return date.toISOString();
}

/** Akun contoh: sebagian besar karyawan Casual & beberapa atasan punya akun, dengan status beragam (pola tetap). */
function getAccounts(): AccountRecord[] {
  if (globalForMock.mockMobileAccounts) return globalForMock.mockMobileAccounts;

  const employees = getStore().employees.filter((employee) => getEmployeeActiveStatus(employee.id) === EMPLOYEE_ACTIVE_STATUS.active);
  const accounts: AccountRecord[] = [];
  employees.forEach((employee, index) => {
    const isCasual = employee.employment_status === CASUAL_STATUS;
    // Casual: 9 dari 10 punya akun. Lainnya: 1 dari 4.
    if (isCasual ? index % 10 === 9 : index % 4 !== 0) return;

    const kind = index % 13;
    const status: MobileAccountStatus = kind === 3 ? "never_logged_in" : kind === 7 ? "awaiting_device" : kind === 11 ? "inactive" : "active";
    const phone = PHONES[index % PHONES.length];
    const boundAt = daysAgo(14 - (index % 10), 6);
    const createdAt = daysAgo(17 - (index % 10), 9);
    const history: MobileAccountHistoryItem[] = [
      { event: "created", label: "Akun dibuat", note: null, device_name: null, actor_name: "Superadmin", created_at: createdAt },
    ];
    if (status !== "never_logged_in") {
      history.unshift({
        event: "first_login_bound",
        label: "Login pertama — akun terikat ke perangkat",
        note: null,
        device_name: phone,
        actor_name: employee.name,
        created_at: boundAt,
      });
    }
    if (status === "awaiting_device") {
      history.unshift({
        event: "device_unbound",
        label: "Lepas ikatan HP",
        note: "HP rusak",
        device_name: phone,
        actor_name: "Superadmin",
        created_at: daysAgo(2, 15),
      });
    }

    accounts.push({
      id: `mu-${employee.id}`,
      employee_id: employee.id,
      username: index % 3 === 0 ? employee.name.toLowerCase().split(" ").slice(0, 2).join(".").replace(/[^a-z.]/g, "") : null,
      status,
      last_login_at: status === "active" ? daysAgo(0, 7) : status === "never_logged_in" ? null : boundAt,
      device:
        status === "active"
          ? {
              name: phone,
              platform: "Android",
              // Android 10–14; 1 dari 9 HP masih memakai aplikasi versi lama.
              os_version: String(10 + (index % 5)),
              app_version: index % 9 === 0 ? "1.0.1" : MIN_APP_VERSION,
              device_id: `${(index * 7919).toString(16).padStart(4, "0").slice(0, 4)}…${(index * 104729).toString(16).slice(-4)}`,
              bound_at: boundAt,
              last_seen_at: daysAgo(0, 7),
            }
          : null,
      last_unbound: status === "awaiting_device" ? { device_name: phone, unbound_at: daysAgo(2, 15) } : null,
      pending: status === "active" && index % 17 === 0 ? { count: 1 + (index % 3), reported_at: daysAgo(0, 7) } : status === "active" ? { count: 0, reported_at: daysAgo(0, 7) } : null,
      history,
    });
  });

  globalForMock.mockMobileAccounts = accounts;
  return accounts;
}

/** Kemampuan dihitung dari status & bawahan Casual aktif (seluruh keturunan, disederhanakan: bawahan langsung). */
function capabilitiesOf(employeeId: string, employmentStatus: string) {
  const store = getStore();
  const active = getActiveAssignments();
  const myAssignmentIds = new Set(active.filter((item) => item.employee_id === employeeId).map((item) => item.id));
  const subordinates = new Set(
    active
      .filter((item) => item.supervisor_assignment_ids.some((id) => myAssignmentIds.has(id)))
      .filter((item) => store.employees.find((employee) => employee.id === item.employee_id)?.employment_status === CASUAL_STATUS)
      .map((item) => item.employee_id),
  );
  const isCasual = employmentStatus === CASUAL_STATUS;
  return {
    clock_self: isCasual,
    clock_subordinates: subordinates.size > 0,
    subordinate_count: subordinates.size,
    approve: subordinates.size > 0,
    self_service: isCasual,
  };
}

function toRow(employeeId: string): MobileAccountRow | null {
  const employee = getStore().employees.find((item) => item.id === employeeId);
  const identity = toEmployeeIdentity(employeeId);
  if (!employee || !identity) return null;
  const account = getAccounts().find((item) => item.employee_id === employeeId) ?? null;
  return {
    employee: identity,
    account: account
      ? {
          id: account.id,
          email: employee.email,
          username: account.username,
          status: account.status,
          last_login_at: account.last_login_at,
        }
      : null,
    capabilities: capabilitiesOf(employee.id, String(employee.employment_status)),
    device: account?.device ? { name: account.device.name, bound_at: account.device.bound_at, last_seen_at: account.device.last_seen_at } : null,
    last_unbound: account?.last_unbound ?? null,
    pending_events: account?.pending ?? null,
  };
}

/** Sub unit jabatan aktif karyawan (untuk cakupan Admin Sub Unit). */
function subUnitIdsOf(employeeId: string): string[] {
  return getActiveAssignments()
    .filter((item) => item.employee_id === employeeId)
    .map((item) => item.sub_unit_id);
}

function activeEmployeeIds(subUnitId: string | null): string[] {
  return getStore()
    .employees.filter((employee) => getEmployeeActiveStatus(employee.id) === EMPLOYEE_ACTIVE_STATUS.active)
    .filter((employee) => subUnitId === null || subUnitIdsOf(employee.id).includes(subUnitId))
    .map((employee) => employee.id);
}

export function mockListMobileAccounts(subUnitId: string | null): MockResult<MobileAccountRow[]> {
  const rows = activeEmployeeIds(subUnitId)
    .map(toRow)
    .filter((row) => row !== null)
    .sort((a, b) => a.employee.name.localeCompare(b.employee.name));
  return success("Daftar akun & perangkat", rows);
}

export function mockMobileAccountSummary(subUnitId: string | null): MockResult<MobileAccountSummary> {
  const rows = mockListMobileAccounts(subUnitId).body.data;
  const records = new Map(getAccounts().map((account) => [account.employee_id, account]));
  const withPending = rows.filter((row) => (row.pending_events?.count ?? 0) > 0);
  const activeRows = rows.filter((row) => row.account?.status === "active");
  const casualRows = rows.filter((row) => row.employee.employment_status === CASUAL_STATUS);
  const devices = rows.map((row) => records.get(row.employee.id)?.device).filter((device) => device != null);
  const androidVersion = (device: { os_version: string }) => Number.parseInt(device.os_version, 10) || 0;

  // Regu yang punya minimal satu lokasi absen aktif.
  const { locations, links } = getLocationStore();
  const activeLocationIds = new Set(locations.filter((item) => item.is_active).map((item) => item.id));
  const groupsWithLocation = new Set(links.filter((link) => activeLocationIds.has(link.location_id)).map((link) => link.group_id));

  const sevenDaysAgo = daysAgo(7);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
  const notLoggedIn7Days = rows.filter((row) => {
    if (row.account?.status !== "never_logged_in") return false;
    const createdAt = records.get(row.employee.id)?.history.find((item) => item.event === "created")?.created_at;
    return createdAt !== undefined && createdAt < sevenDaysAgo;
  });
  const awaitingDevice = rows.filter((row) => row.account?.status === "awaiting_device");
  const needsHelp = new Set([...notLoggedIn7Days, ...awaitingDevice, ...withPending].map((row) => row.employee.id));

  const statusCounts = new Map<string, number>();
  activeRows.forEach((row) => {
    const label = row.employee.employment_status ?? "Lainnya";
    statusCounts.set(label, (statusCounts.get(label) ?? 0) + 1);
  });

  return success("Ringkasan akun & perangkat", {
    active_accounts: activeRows.length,
    active_employees: rows.length,
    casual_without_account: casualRows.filter((row) => !row.account).length,
    bound_devices: rows.filter((row) => row.device).length,
    never_logged_in: rows.filter((row) => row.account?.status === "never_logged_in").length,
    pending_events: { count: withPending.reduce((sum, row) => sum + (row.pending_events?.count ?? 0), 0), devices: withPending.length },
    active_by_status: [...statusCounts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    inactive_accounts: rows.filter((row) => row.account?.status === "inactive").length,
    casual: {
      total: casualRows.length,
      ready: casualRows.filter((row) => row.account?.status === "active" && row.device).length,
      never_logged_in: casualRows.filter((row) => row.account?.status === "never_logged_in").length,
      without_account: casualRows.filter((row) => !row.account).length,
      in_groups_without_location: casualRows.filter((row) => {
        const group = workGroupOf(row.employee.id);
        return group !== null && !groupsWithLocation.has(group.id);
      }).length,
    },
    devices: {
      android_14_plus: devices.filter((device) => androidVersion(device) >= 14).length,
      android_11_13: devices.filter((device) => androidVersion(device) >= 11 && androidVersion(device) <= 13).length,
      android_10_below: devices.filter((device) => androidVersion(device) <= 10).length,
      outdated_app: devices.filter((device) => compareVersions(device.app_version, MIN_APP_VERSION) < 0).length,
      min_app_version: MIN_APP_VERSION,
      changed_this_month: getAccounts().filter((account) =>
        account.history.some((item) => item.event === "device_unbound" && item.created_at >= monthStart),
      ).length,
    },
    needs_help: {
      total: needsHelp.size,
      not_logged_in_7_days: notLoggedIn7Days.length,
      awaiting_device: awaitingDevice.length,
      pending_events: withPending.length,
    },
  });
}

/** Versi aplikasi minimum; di backend berupa pengaturan `min_app_version` (keputusan pemilik). */
const MIN_APP_VERSION = "1.0.3";

/** Bandingkan versi "1.0.10" vs "1.0.3": negatif = a lebih lama. */
function compareVersions(a: string, b: string): number {
  const partsA = a.split(".").map(Number);
  const partsB = b.split(".").map(Number);
  for (let index = 0; index < Math.max(partsA.length, partsB.length); index++) {
    const difference = (partsA[index] ?? 0) - (partsB[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

function findAccount(userId: string, subUnitId: string | null): AccountRecord | null {
  const account = getAccounts().find((item) => item.id === userId) ?? null;
  if (!account) return null;
  if (subUnitId !== null && !subUnitIdsOf(account.employee_id).includes(subUnitId)) return null;
  return account;
}

export function mockGetMobileAccount(userId: string, subUnitId: string | null): MockResult<MobileAccountDetail | null> {
  const account = findAccount(userId, subUnitId);
  const row = account ? toRow(account.employee_id) : null;
  if (!account || !row || !row.account) return failure(404, "Akun tidak ditemukan.");

  const groups = getLocationStore();
  return success("Detail akun", {
    ...row,
    account: row.account,
    device: account.device,
    tokens: account.device ? { refresh_expires_at: daysAgo(-30) } : null,
    history: account.history,
    cached_locations_count: row.capabilities.clock_self ? Math.min(2, groups.locations.filter((item) => item.is_active).length) : 0,
  });
}

function addHistory(account: AccountRecord, event: string, label: string, actor: AuditActor, deviceName: string | null = null, note: string | null = null) {
  account.history.unshift({
    event,
    label,
    note,
    device_name: deviceName,
    actor_name: actor.name,
    created_at: new Date().toISOString(),
  });
}

function checkUsername(username: string, ignoreId: string | null): string | null {
  const error = usernameError(username);
  if (error) return error;
  const value = username.trim().toLowerCase();
  if (value && getAccounts().some((item) => item.id !== ignoreId && item.username?.toLowerCase() === value)) return "Username sudah dipakai.";
  return null;
}

export function mockCreateMobileAccount(payload: CreateMobileAccountPayload, actor: AuditActor): MockResult<MobileAccountRow | null> {
  const employee = getStore().employees.find((item) => item.id === payload.employee_id);
  const errors: Record<string, string[]> = {};
  if (!employee) errors.employee_id = ["Karyawan tidak ditemukan."];
  else if (getEmployeeActiveStatus(employee.id) !== EMPLOYEE_ACTIVE_STATUS.active) errors.employee_id = ["Karyawan tidak aktif."];
  else if (getAccounts().some((item) => item.employee_id === employee.id)) errors.employee_id = ["Karyawan ini sudah punya akun."];
  const usernameProblem = checkUsername(payload.username ?? "", null);
  if (usernameProblem) errors.username = [usernameProblem];
  if ((payload.password ?? "").length < 8) errors.password = ["Kata sandi minimal 8 karakter."];
  if (employee && !employee.nik && !employee.email && !employee.registration_number && !payload.username?.trim()) {
    errors.username = ["Karyawan tidak punya NIK, email, atau No. Registrasi. Isi username sebagai pengenal login."];
  }
  if (Object.keys(errors).length > 0 || !employee) return failure(422, "Akun belum bisa dibuat.", errors);

  const account: AccountRecord = {
    id: createId("mu"),
    employee_id: employee.id,
    username: payload.username?.trim() || null,
    status: "never_logged_in",
    last_login_at: null,
    device: null,
    last_unbound: null,
    pending: null,
    history: [],
  };
  addHistory(account, "created", "Akun dibuat", actor);
  getAccounts().push(account);
  recordAuditLog(actor, { action: "dibuat", entity_type: "akun-mobile", entity_id: account.id, entity_label: employee.name });
  return success("Akun mobile berhasil dibuat", toRow(employee.id), 201);
}

export function mockBulkCreateMobileAccounts(employeeIds: string[], actor: AuditActor): MockResult<BulkCreateResult | null> {
  if (!Array.isArray(employeeIds) || employeeIds.length === 0) {
    return failure(422, "Pilih minimal satu karyawan.", { employee_ids: ["Pilih minimal satu karyawan."] });
  }
  const result: BulkCreateResult = { created: [], failed: [] };
  for (const employeeId of employeeIds) {
    const password = `Kebun#${String(Math.floor(1000 + Math.random() * 9000))}`;
    const response = mockCreateMobileAccount({ employee_id: employeeId, username: "", password }, actor);
    const name = getStore().employees.find((item) => item.id === employeeId)?.name ?? employeeId;
    if (response.status === 201 && response.body.data) {
      const row = response.body.data;
      result.created.push({
        employee_id: employeeId,
        name,
        login_hint: row.employee.nik ? `NIK ${row.employee.nik}` : (row.account?.email ?? row.employee.registration_number ?? "-"),
        password,
      });
    } else {
      result.failed.push({ employee_id: employeeId, name, reason: Object.values(response.body.errors ?? {})[0]?.[0] ?? response.body.message });
    }
  }
  return success(`${result.created.length} akun berhasil dibuat`, result);
}

export function mockUpdateMobileUsername(userId: string, username: string, actor: AuditActor): MockResult<MobileAccountRow | null> {
  const account = findAccount(userId, null);
  if (!account) return failure(404, "Akun tidak ditemukan.");
  const problem = checkUsername(username ?? "", userId);
  if (problem) return failure(422, "Username belum benar.", { username: [problem] });
  const before = account.username;
  account.username = username.trim() || null;
  addHistory(account, "username_changed", `Username diubah (${before ?? "-"} → ${account.username ?? "-"})`, actor);
  recordAuditLog(actor, { action: "diubah", entity_type: "akun-mobile", entity_id: account.id, entity_label: toRow(account.employee_id)?.employee.name ?? null });
  return success("Username diperbarui", toRow(account.employee_id));
}

function unbind(account: AccountRecord, reason: string, actor: AuditActor) {
  if (account.device) {
    account.last_unbound = { device_name: account.device.name, unbound_at: new Date().toISOString() };
    addHistory(account, "device_unbound", "Lepas ikatan HP", actor, account.device.name, reason);
    account.device = null;
  }
  if (account.status === "active") account.status = "awaiting_device";
}

export function mockResetMobilePassword(
  userId: string,
  password: string,
  subUnitId: string | null,
  actor: AuditActor,
): MockResult<DeviceActionResult | null> {
  const account = findAccount(userId, subUnitId);
  if (!account) return failure(404, "Akun tidak ditemukan.");
  if ((password ?? "").length < 8) return failure(422, "Kata sandi belum benar.", { password: ["Kata sandi minimal 8 karakter."] });
  const pending = account.pending;
  unbind(account, "reset kata sandi", actor);
  addHistory(account, "password_reset", "Reset kata sandi — ikatan HP lama dilepas otomatis", actor);
  recordAuditLog(actor, { action: "diubah", entity_type: "akun-mobile", entity_id: account.id, entity_label: "Reset kata sandi" });
  return success("Kata sandi direset", { pending_events: pending });
}

const UNBIND_LABEL: Record<string, string> = { broken: "HP rusak", replaced: "Ganti HP baru", lost: "HP hilang" };

export function mockUnbindMobileDevice(
  userId: string,
  reason: string,
  reasonText: string | null,
  subUnitId: string | null,
  actor: AuditActor,
): MockResult<DeviceActionResult | null> {
  const account = findAccount(userId, subUnitId);
  if (!account) return failure(404, "Akun tidak ditemukan.");
  if (!["broken", "replaced", "lost", "other"].includes(reason)) return failure(422, "Alasan wajib diisi.", { reason: ["Pilih alasan."] });
  if (reason === "other" && !reasonText?.trim()) return failure(422, "Alasan wajib diisi.", { other: ["Tulis alasannya."] });
  if (!account.device) return failure(422, "Akun ini tidak sedang terikat ke HP.");
  const pending = account.pending;
  unbind(account, reason === "other" ? reasonText!.trim() : UNBIND_LABEL[reason], actor);
  recordAuditLog(actor, { action: "diubah", entity_type: "akun-mobile", entity_id: account.id, entity_label: "Lepas ikatan HP" });
  return success("Ikatan HP dilepas", { pending_events: pending });
}

export function mockRevokeMobileTokens(userId: string, subUnitId: string | null, actor: AuditActor): MockResult<null> {
  const account = findAccount(userId, subUnitId);
  if (!account) return failure(404, "Akun tidak ditemukan.");
  addHistory(account, "tokens_revoked", "Semua token dicabut — karyawan harus login ulang", actor, account.device?.name ?? null);
  return success("Token dicabut", null);
}

/** Aktif / nonaktif akun mobile. null = bukan akun mobile (biarkan mock akun web yang menangani). */
export function mockSetMobileAccountActive(userId: string, active: boolean, actor: AuditActor): MockResult<null> | null {
  const account = getAccounts().find((item) => item.id === userId);
  if (!account) return null;
  if (active) {
    account.status = account.device ? "active" : account.history.some((item) => item.event === "first_login_bound") ? "awaiting_device" : "never_logged_in";
  } else {
    account.status = "inactive";
    account.device = null;
  }
  addHistory(account, active ? "activated" : "deactivated", active ? "Akun diaktifkan" : "Akun dinonaktifkan", actor);
  recordAuditLog(actor, { action: "diubah", entity_type: "akun-mobile", entity_id: account.id, entity_label: active ? "Diaktifkan" : "Dinonaktifkan" });
  return success(active ? "Akun diaktifkan" : "Akun dinonaktifkan", null);
}

/** Ringkasan akun mobile untuk resource karyawan (kolom & tab "Akun Mobile" di Data Karyawan). */
export function mobileAccountOf(employeeId: string) {
  const account = getAccounts().find((item) => item.employee_id === employeeId);
  return account ? { id: account.id, status: account.status, device_name: account.device?.name ?? null } : null;
}
