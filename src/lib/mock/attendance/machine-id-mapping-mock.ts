/**
 * DATA CONTOH (MOCK) PEMETAAN ID MESIN — pengganti backend selama AUTH_MOCK=true.
 *
 * Dipanggil route handler src/app/api/machine-id-mappings/**.
 *   - Tersimpan hanya PENGECUALIAN (manual_picked, manual_name_confirmed, ignored); ID mesin unik untuk semua subunit.
 *   - Baris "Otomatis (No. Reg)" dibuat saat diminta: baris file mesin yang ID-nya = No. Registrasi karyawan (tanpa id).
 *   - Setiap simpan / ubah / lepas dicatat di riwayat pemetaan dan Log Audit.
 */
import type {
  EmployeeSuggestion,
  MachineIdMapping,
  MappingBulkPayload,
  MappingHistory,
  MappingHistoryAction,
  MappingList,
  MappingQuery,
  MappingUpdatePayload,
  MatchMethod,
} from "@/features/konversi-finger-print";
import { MONTH_NAMES } from "@/lib/date";

import { recordAuditLog } from "../audit-log-mock";
import { failure, success, type MockResult } from "../mock-response";
import { currentMockActor, currentMockSubUnitId } from "../mock-scope";
import { suggestEmployees } from "./fingerprint-conversion-mock";
import { MOCK_FP_EMPLOYEES, MOCK_MACHINE_ROWS, toMatchEmployee } from "./fingerprint-data";
import { createFingerprintId, getFingerprintStore, type StoredMapping } from "./fingerprint-store";

const PER_PAGE = 10;
const METHODS: MatchMethod[] = ["manual_picked", "manual_name_confirmed", "ignored"];

function employeeOf(id: string | null) {
  return id ? MOCK_FP_EMPLOYEES.find((employee) => employee.id === id) ?? null : null;
}

function toResource(mapping: StoredMapping): MachineIdMapping {
  const employee = employeeOf(mapping.employee_id);
  return {
    id: mapping.id,
    machine_id: mapping.machine_id,
    machine_name: mapping.machine_name,
    employee: employee ? toMatchEmployee(employee) : null,
    match_method: mapping.match_method,
    created_by: mapping.created_by,
    created_at: mapping.created_at,
    origin_conversion: mapping.origin_conversion,
  };
}

/** Baris otomatis: ID mesin = No. Registrasi, tanpa pemetaan tersimpan. */
function autoRows(): MachineIdMapping[] {
  const saved = new Set(getFingerprintStore().mappings.map((item) => item.machine_id));
  return MOCK_MACHINE_ROWS.filter((row) => !saved.has(row.machine_id)).flatMap((row) => {
    const employee = MOCK_FP_EMPLOYEES.find((item) => item.registration_number === row.machine_id);
    if (!employee) return [];
    return [{
      id: null, machine_id: row.machine_id, machine_name: row.machine_name, employee: toMatchEmployee(employee),
      match_method: null, created_by: null, created_at: null, origin_conversion: null,
    }];
  });
}

/** Admin Sub Unit hanya melihat pemetaan karyawan subunitnya (dan ID yang diabaikan). */
function visible(row: MachineIdMapping, scope: string | null): boolean {
  if (!scope || !row.employee) return true;
  return MOCK_FP_EMPLOYEES.find((item) => item.id === row.employee!.id)?.sub_unit_id === scope;
}

/** Kalimat riwayat, mis. "Dipetakan ke Heri Kasrian (1541)". */
function describe(method: MatchMethod, employeeId: string | null): string {
  const employee = employeeOf(employeeId);
  if (method === "ignored" || !employee) return "Diabaikan (scan tidak dipakai)";
  const who = `${employee.name} (${employee.registration_number})`;
  return method === "manual_name_confirmed" ? `Nama dikonfirmasi: ${who}` : `Dipetakan ke ${who}`;
}

function addHistory(mappingId: string, action: MappingHistoryAction, description: string, origin: { id: string; label: string } | null, actor: { id: string | null; name: string }) {
  const store = getFingerprintStore();
  (store.history[mappingId] ??= []).unshift({
    id: createFingerprintId("fph"),
    action,
    description,
    origin,
    actor,
    created_at: new Date().toISOString(),
  });
}

/** Pengganti backend `GET /machine-id-mappings?filter=&search=&page=`. */
export async function mockListMappings(query: Partial<MappingQuery>): Promise<MockResult<MappingList>> {
  const scope = await currentMockSubUnitId();
  const manual = getFingerprintStore()
    .mappings.map(toResource)
    .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))
    .filter((row) => visible(row, scope));
  const auto = autoRows().filter((row) => visible(row, scope));
  const filter = query.filter ?? "manual";
  const keyword = (query.search ?? "").trim().toLowerCase();
  const rows = (filter === "manual" ? manual : filter === "auto" ? auto : [...manual, ...auto]).filter(
    (row) =>
      !keyword ||
      row.machine_id.includes(keyword) ||
      row.machine_name.toLowerCase().includes(keyword) ||
      row.employee?.name.toLowerCase().includes(keyword) ||
      row.employee?.registration_number.includes(keyword),
  );
  const page = Math.max(1, Number(query.page) || 1);

  return success("Pemetaan ID mesin", {
    counts: { manual: manual.length, auto: auto.length, all: manual.length + auto.length },
    items: rows.slice((page - 1) * PER_PAGE, page * PER_PAGE),
    meta: { page, per_page: PER_PAGE, total: rows.length },
  });
}

/** Pengganti backend `POST /machine-id-mappings/bulk`. */
export async function mockSaveMappings(payload: Partial<MappingBulkPayload>): Promise<MockResult<MachineIdMapping[] | null>> {
  const store = getFingerprintStore();
  const conversion = store.conversions.find((item) => item.id === payload.conversion_id);
  const items = payload.items ?? [];
  if (!conversion) return failure(422, "Konversi asal tidak ditemukan.", { conversion_id: ["Konversi asal tidak ditemukan."] });
  if (!items.length) return failure(422, "Belum ada pemetaan yang dipilih.", { items: ["Pilih minimal satu pemetaan."] });

  const invalid = items.find(
    (item) => !item.machine_id || !METHODS.includes(item.match_method) || (item.match_method !== "ignored" && !employeeOf(item.employee_id)),
  );
  if (invalid) return failure(422, "Ada pemetaan yang belum lengkap.", { items: [`Pemetaan ID ${invalid.machine_id || "?"} belum lengkap.`] });

  const actor = await currentMockActor();
  const by = { id: actor.id, name: actor.name };
  const [year, month] = conversion.period.split("-").map(Number);
  const origin = { id: conversion.id, label: `konversi ${MONTH_NAMES[month - 1].slice(0, 3)} ${year}` };

  const saved = items.map((item) => {
    const employeeId = item.match_method === "ignored" ? null : item.employee_id;
    const existing = store.mappings.find((mapping) => mapping.machine_id === item.machine_id);
    if (existing) {
      Object.assign(existing, { employee_id: employeeId, match_method: item.match_method, machine_name: item.machine_name });
      addHistory(existing.id, item.match_method === "ignored" ? "ignored" : "changed", describe(item.match_method, employeeId), origin, by);
      return existing;
    }
    const mapping: StoredMapping = {
      id: createFingerprintId("fpm"),
      machine_id: item.machine_id,
      machine_name: item.machine_name,
      employee_id: employeeId,
      match_method: item.match_method,
      created_by: by,
      created_at: new Date().toISOString(),
      origin_conversion: origin,
    };
    store.mappings.push(mapping);
    addHistory(mapping.id, item.match_method === "ignored" ? "ignored" : "created", describe(item.match_method, employeeId), origin, by);
    return mapping;
  });

  recordAuditLog(actor, {
    action: "dibuat",
    entity_type: "pemetaan-id-mesin",
    entity_id: null,
    entity_label: `${saved.length} pemetaan ID mesin dari ${conversion.file_name}`,
  });
  return success(`${saved.length} pemetaan tersimpan di Pemetaan ID Mesin.`, saved.map(toResource), 201);
}

/** Pengganti backend `PUT /machine-id-mappings/{id}`. */
export async function mockUpdateMapping(id: string, payload: Partial<MappingUpdatePayload>): Promise<MockResult<MachineIdMapping | null>> {
  const mapping = getFingerprintStore().mappings.find((item) => item.id === id);
  if (!mapping) return failure(404, "Pemetaan ID mesin tidak ditemukan.");

  const method = payload.match_method;
  if (!method || !METHODS.includes(method)) return failure(422, "Cara cocok tidak dikenal.", { match_method: ["Cara cocok tidak dikenal."] });
  const employeeId = method === "ignored" ? null : payload.employee_id ?? null;
  if (method !== "ignored" && !employeeOf(employeeId)) return failure(422, "Karyawan wajib dipilih.", { employee_id: ["Karyawan wajib dipilih."] });

  const actor = await currentMockActor();
  mapping.employee_id = employeeId;
  mapping.match_method = method;
  addHistory(mapping.id, method === "ignored" ? "ignored" : "changed", describe(method, employeeId), null, { id: actor.id, name: actor.name });
  recordAuditLog(actor, { action: "diubah", entity_type: "pemetaan-id-mesin", entity_id: mapping.id, entity_label: `ID mesin ${mapping.machine_id}` });

  return success("Pemetaan ID mesin diperbarui. Berlaku untuk konversi berikutnya.", toResource(mapping));
}

/** Pengganti backend `DELETE /machine-id-mappings/{id}` (Lepas Pasangan / Pakai Lagi). */
export async function mockDeleteMapping(id: string): Promise<MockResult<null>> {
  const store = getFingerprintStore();
  const mapping = store.mappings.find((item) => item.id === id);
  if (!mapping) return failure(404, "Pemetaan ID mesin tidak ditemukan.");

  const actor = await currentMockActor();
  store.mappings = store.mappings.filter((item) => item.id !== id);
  addHistory(id, "released", "Pasangan dilepas; kembali dicocokkan lewat No. Registrasi", null, { id: actor.id, name: actor.name });
  recordAuditLog(actor, { action: "dihapus", entity_type: "pemetaan-id-mesin", entity_id: id, entity_label: `ID mesin ${mapping.machine_id}` });

  return success("Pasangan ID mesin dilepas. Berlaku untuk konversi berikutnya.", null);
}

/** Pengganti backend `GET /machine-id-mappings/{id}/history`. */
export function mockMappingHistory(id: string): MockResult<MappingHistory | null> {
  const store = getFingerprintStore();
  const mapping = store.mappings.find((item) => item.id === id);
  if (!mapping) return failure(404, "Pemetaan ID mesin tidak ditemukan.");

  // Dipakai = konversi yang diterapkan setelah pemetaan ini dibuat.
  const usedCount = store.conversions.filter(
    (item) => item.status !== "draft" && item.applied_at !== null && item.applied_at >= mapping.created_at,
  ).length;
  return success("Riwayat pemetaan ID mesin", { mapping: toResource(mapping), used_count: usedCount, entries: store.history[id] ?? [] });
}

/** Pengganti backend `GET /machine-id-mappings/employee-options?machine_name=&search=`. */
export async function mockMappingEmployeeOptions(machineName: string, search: string): Promise<MockResult<EmployeeSuggestion[]>> {
  const scope = await currentMockSubUnitId();
  const filter = (employee: (typeof MOCK_FP_EMPLOYEES)[number]) =>
    employee.category !== "pkwt" && (!scope || employee.sub_unit_id === scope);
  return success("Pilihan karyawan", suggestEmployees(machineName, search, filter));
}
