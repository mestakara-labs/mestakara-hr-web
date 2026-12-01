/**
 * DATA CONTOH (MOCK) KONVERSI FINGER PRINT — pengganti backend selama AUTH_MOCK=true.
 *
 * Dipanggil route handler src/app/api/fingerprint-conversions/** dan /api/fingerprint-conversion-settings.
 * Aturannya sama dengan kontrak backend (docs/prompt-backend-konversi-finger-print.md):
 *   - ID mesin dicocokkan PERSIS dengan No. Registrasi; Pemetaan ID Mesin menang atas No. Registrasi;
 *   - ada scan -> K (scan tunggal juga K); tanpa scan -> kosong; tanggal di luar rentang file tidak disentuh;
 *   - scan setelah tengah malam dihitung untuk hari sebelumnya bila jadwal hari sebelumnya shift malam (tanpa jam batas),
 *     bila pengaturan menyala;
 *   - yang berlaku data terakhir: ada scan -> K walaupun sebelumnya dari mobile / pengajuan / koreksi manual (conflict =
 *     mengganti); tanpa scan -> data mobile / pengajuan / koreksi manual tetap;
 *   - pratinjau dihitung saat diminta dari scan + pemetaan + pengaturan SAAT INI.
 * File yang diunggah TIDAK benar-benar dibaca (kecuali .csv: judul "Daftar Catatan" & baris "Periode:");
 * isinya selalu data contoh di fingerprint-data.ts. Pemicu galat untuk mencoba tampilan:
 *   - nama file berisi "salah" / "bukan", atau .csv tanpa teks "Daftar Catatan"  -> 422 file_not_recognized
 *   - nama file berisi nama bulan lain dari periode terpilih (mis. "September")   -> 422 period_mismatch
 */
import type {
  ApplyResult,
  CancelApplyResult,
  ConversionCategory,
  ConversionList,
  ConversionListQuery,
  ConversionSettings,
  ConversionSettingsPayload,
  EmployeeSuggestion,
  FingerprintConversion,
  MatchList,
  MatchResult,
  MatchRow,
  PreviewCell,
  PreviewQuery,
  PreviewResult,
  PreviewRow,
  PreviewSummary,
  RawPreviewRow,
} from "@/features/konversi-finger-print";
import { MONTH_NAMES } from "@/lib/date";

import { recordAuditLog } from "../audit-log-mock";
import { backendOnly, failure, success, type MockResult } from "../mock-response";
import { currentMockActor, currentMockSubUnitId } from "../mock-scope";
import {
  datesOfPeriod,
  existingDayOf,
  machineNameOf,
  MOCK_FP_EMPLOYEES,
  MOCK_MACHINE_ROWS,
  nameSimilarity,
  scansOf,
  toMatchEmployee,
  type MockFpEmployee,
  type MockMachineRow,
} from "./fingerprint-data";
import { createFingerprintId, getFingerprintStore, type StoredConversion } from "./fingerprint-store";

/** Ukuran file maksimal (MB). */
const MAX_FILE_MB = 10;
const ALLOWED_EXTENSIONS = ["xlsx", "xls", "csv"];

/** Sub unit dari user yang login (Admin Sub Unit); null = semua. */
type Scope = string | null;

// ---------------------------------------------------------------------------
// Galat 422 khusus konversi: { message, errors.file, code, file_period? }
// ---------------------------------------------------------------------------

/** Galat 422 dengan kode khusus, mis. conversionError("period_mismatch", "...", "2026-09"). */
function conversionError(code: string, message: string, filePeriod?: string): MockResult<null> {
  const result = failure(422, message, { file: [message] });
  // Kunci tambahan di samping `message` (kontrak backend), dibaca FE dari JSON mentah.
  Object.assign(result.body, { code, ...(filePeriod ? { file_period: filePeriod } : {}) });
  return result;
}

// ---------------------------------------------------------------------------
// Pencocokan ID mesin -> karyawan
// ---------------------------------------------------------------------------

interface InternalMatch {
  row: MockMachineRow;
  employee: MockFpEmployee | null;
  result: MatchResult;
  scanDays: number;
}

/** Tanggal (nomor hari) di dalam rentang file. */
function fileDays(conversion: StoredConversion): { first: number; last: number } {
  return { first: Number(conversion.file_period_start.slice(8, 10)), last: Number(conversion.file_period_end.slice(8, 10)) };
}

/** Jam scan baris mesin, hanya tanggal di dalam rentang file. */
function scansInRange(conversion: StoredConversion, row: MockMachineRow): Record<number, string[]> {
  const { first, last } = fileDays(conversion);
  const all = scansOf(row, conversion.period);
  return Object.fromEntries(Object.entries(all).filter(([day]) => Number(day) >= first && Number(day) <= last));
}

/** Karyawan ini masuk jangkauan konversi (subunit terpilih & subunit Admin Sub Unit)? */
function inScope(employee: MockFpEmployee, conversion: StoredConversion, scope: Scope): boolean {
  if (scope && employee.sub_unit_id !== scope) return false;
  if (conversion.sub_unit && employee.sub_unit_id !== conversion.sub_unit.id) return false;
  return true;
}

/** Hasil pencocokan semua baris file. */
function computeMatches(conversion: StoredConversion, scope: Scope): InternalMatch[] {
  const { mappings } = getFingerprintStore();

  return MOCK_MACHINE_ROWS.map((row): InternalMatch => {
    const scanDays = Object.keys(scansInRange(conversion, row)).length;
    const mapping = mappings.find((item) => item.machine_id === row.machine_id);
    const byMapping = mapping?.employee_id ? MOCK_FP_EMPLOYEES.find((item) => item.id === mapping.employee_id) ?? null : null;
    const byRegistration = MOCK_FP_EMPLOYEES.find((item) => item.registration_number === row.machine_id.trim()) ?? null;
    const employee = mapping ? byMapping : byRegistration;

    const decide = (): MatchResult => {
      if (scanDays === 0) return "skipped_no_scan";
      if (mapping && !mapping.employee_id) return "ignored";
      if (!employee) return "unknown";
      if (!inGroup(employee.category, conversion.employee_category)) return "skipped_not_in_category";
      if (!inScope(employee, conversion, scope)) return "skipped_out_of_scope";
      if (mapping) return "saved_mapping";
      // Nama di mesin dipotong 15 huruf: potongan itu tidak dianggap berbeda.
      return machineNameOf(employee.name) === row.machine_name ? "auto_registration" : "name_mismatch";
    };

    return { row, employee, result: decide(), scanDays };
  });
}

/** Karyawan kelompok ini (dalam jangkauan) yang tidak punya ID di file. */
function withoutFingerprint(conversion: StoredConversion, matches: InternalMatch[], scope: Scope) {
  const matchedIds = new Set(matches.filter((item) => item.employee).map((item) => item.employee!.id));
  const rest = MOCK_FP_EMPLOYEES.filter(
    (employee) => inGroup(employee.category, conversion.employee_category) && inScope(employee, conversion, scope) && !matchedIds.has(employee.id),
  );
  return { with_mobile: rest.filter((item) => item.mobile).length, without_data: rest.filter((item) => !item.mobile).length };
}

const isUsable = (result: MatchResult) => result === "auto_registration" || result === "saved_mapping";
const needsAction = (result: MatchResult) => result === "name_mismatch" || result === "unknown";

// ---------------------------------------------------------------------------
// Pratinjau Daftar Hadir
// ---------------------------------------------------------------------------

/** Jam ("HH:MM") sebelum jam batas = pulang shift malam hari sebelumnya. */
/** Karyawan ber-kategori `category` termasuk kelompok konversi? "all" = Casual + Daily Worker (bukan Tetap / PKWT). */
function inGroup(category: string, group: ConversionCategory): boolean {
  return group === "all" ? category === "casual" || category === "daily_worker" : category === group;
}

/** Konversi kelompok `newer` menggantikan konversi kelompok `older`? "all" mencakup semuanya; kategori hanya dirinya. */
function covers(newer: ConversionCategory, older: ConversionCategory): boolean {
  return newer === "all" || newer === older;
}

/**
 * Pengganti Jadwal Kerja di mock: scan pagi (sebelum 12.00) di tanggal d adalah pulang shift malam d-1 bila karyawan
 * itu berpola shift malam dan d-1 ada scan. Backend memakai shift Jadwal Kerja d-1 yang melewati tengah malam.
 */
function isNightShiftReturn(time: string, nightShift: boolean, previousDayHasScan: boolean): boolean {
  return nightShift && previousDayHasScan && time < "12:00";
}

/**
 * Sel satu karyawan untuk semua tanggal periode. Hasilnya juga jumlah scan dini hari yang dipindah / dibuang.
 *   1. Scan dini hari dipindah ke tanggal sebelumnya (kalau tanggal itu masih di dalam rentang file; kalau tidak, dibuang).
 *   2. Tanggal di luar rentang file: outside_file, kode yang sudah ada apa adanya, tanpa scan (tidak ditulis, tidak dihitung).
 *   3. Kode mobile K -> from_mobile; kode lain yang sudah ada + ada scan -> K, conflict (mengganti, data lama jadi
 *      referensi); kode yang sudah ada tanpa scan -> tetap.
 *   4. Ada scan -> K (sumber finger_print); tanpa scan -> L kalau libur jadwal, selain itu kosong.
 */
function buildCells(conversion: StoredConversion, match: InternalMatch, settings: ConversionSettings) {
  const employee = match.employee!;
  const { first, last } = fileDays(conversion);
  const raw = scansInRange(conversion, match.row);
  const own: Record<number, string[]> = {};
  const carried: Record<number, string[]> = {};
  let carriedCount = 0;
  let droppedCount = 0;

  for (const [dayText, times] of Object.entries(raw)) {
    const day = Number(dayText);
    for (const time of times) {
      const previousDayHasScan = (raw[day - 1]?.length ?? 0) > 0;
      if (settings.night_shift_carry_over && isNightShiftReturn(time, Boolean(match.row.night_shift), previousDayHasScan)) {
        if (day - 1 >= first) {
          (carried[day - 1] ??= []).push(time);
          carriedCount++;
        } else {
          droppedCount++;
        }
      } else {
        (own[day] ??= []).push(time);
      }
    }
  }

  const cells = datesOfPeriod(conversion.period).map((date): PreviewCell => {
    const day = Number(date.slice(8, 10));
    const existing = existingDayOf(employee, date);
    const scans = own[day] ?? [];
    const carriedScans = carried[day] ?? [];
    const hasScan = scans.length + carriedScans.length > 0;
    const base = { date, scans, carried_scans: carriedScans };
    // Sumber yang dikirim = AttendanceSource backend: libur jadwal tidak punya baris (null), pengajuan masuk lewat aplikasi (mobile).
    const sourceOf = (value: string | undefined) => (value === "schedule" || !value ? null : value === "leave_request" ? "mobile" : value);

    if (day < first || day > last) {
      return { date, scans: [], carried_scans: [], code: existing?.code ?? null, flag: "outside_file", source: sourceOf(existing?.source) };
    }
    if (existing?.source === "mobile" && existing.code === "K") {
      return { ...base, code: "K", flag: "from_mobile", source: "mobile" };
    }
    if (existing && existing.source !== "schedule") {
      // Data terakhir yang berlaku: ada scan -> K menggantikan kode lama (kode lama jadi referensi di backend).
      if (hasScan && existing.code !== "K") return { ...base, code: "K", flag: "conflict", source: "finger_print" };
      return { ...base, code: existing.code, flag: null, source: sourceOf(existing.source) };
    }
    if (hasScan) {
      // Scan ≤ 06.00 yang tidak digeser (hari sebelumnya bukan shift malam) -> peringatan saja, tetap K.
      const nightScan = scans.some((time) => time <= "06:00");
      const flag = carriedScans.length ? "carried_over" : nightScan ? "night_scan_no_schedule" : null;
      return { ...base, code: "K", flag, source: "finger_print" };
    }
    // Tanpa scan + Jadwal Kerja libur -> L, ikut ditulis saat diterapkan (keputusan owner 30 Nov 2026).
    if (existing?.code === "L") return { ...base, code: "L", flag: null, source: "finger_print" };
    return { ...base, code: null, flag: null, source: null };
  });

  return { cells, carriedCount, droppedCount };
}

interface FullPreview {
  rows: PreviewRow[];
  summary: PreviewSummary;
  matches: InternalMatch[];
}

/** Pratinjau lengkap (semua karyawan) dari keadaan saat ini. */
function computePreview(conversion: StoredConversion, scope: Scope): FullPreview {
  const { mappings, settings } = getFingerprintStore();
  const matches = computeMatches(conversion, scope);
  let carried = 0;
  let dropped = 0;

  const rows = matches
    .filter((match) => isUsable(match.result))
    .map((match): PreviewRow => {
      const built = buildCells(conversion, match, settings);
      carried += built.carriedCount;
      dropped += built.droppedCount;
      const employee = match.employee!;
      // Sel di luar rentang file tidak ikut totals (sama seperti backend).
      const count = (test: (cell: PreviewCell) => boolean) => built.cells.filter((cell) => cell.flag !== "outside_file" && test(cell)).length;
      return {
        employee: { ...toMatchEmployee(employee), cost_center_code: employee.cost_center_code, cost_center_description: employee.cost_center_description },
        machine_id: match.row.machine_id,
        cells: built.cells,
        totals: {
          k: count((cell) => cell.code === "K"),
          l: count((cell) => cell.code === "L"),
          i_s: count((cell) => cell.code === "I" || cell.code === "S"),
        },
      };
    });

  const confirmed = matches.filter(
    (match) =>
      match.result === "saved_mapping" &&
      mappings.find((item) => item.machine_id === match.row.machine_id)?.match_method === "manual_name_confirmed",
  ).length;
  const without = withoutFingerprint(conversion, matches, scope);
  const kDays = rows.reduce((sum, row) => sum + row.cells.filter((cell) => cell.code === "K" && cell.source === "finger_print").length, 0);
  // Batas hari karyawan Casual di mock: 20 hari (Skema Upah "Dibatasi maks. 20 hari").
  // Hanya karyawan Casual (juga di dalam konversi "Semua karyawan").
  const casualIds = new Set(MOCK_FP_EMPLOYEES.filter((employee) => employee.category === "casual").map((employee) => employee.id));
  const kOverLimit = rows
    .filter((row) => casualIds.has(row.employee.id))
    .reduce((sum, row) => sum + Math.max(0, row.totals.k - 20), 0);

  return {
    rows,
    matches,
    summary: {
      employees_filled: rows.length,
      auto_count: rows.length - confirmed,
      confirmed_count: confirmed,
      without_fingerprint: without.with_mobile + without.without_data,
      k_days: kDays,
      carried_over_scans: carried,
      dropped_scans: dropped,
      conflict_count: rows.reduce((sum, row) => sum + row.cells.filter((cell) => cell.flag === "conflict").length, 0),
      k_over_limit: kOverLimit,
      night_scan_no_schedule: rows.reduce(
        (sum, row) => sum + row.cells.filter((cell) => cell.flag === "night_scan_no_schedule").length,
        0,
      ),
      l_days_from_schedule: rows.reduce(
        (sum, row) => sum + row.cells.filter((cell) => cell.code === "L" && cell.source === "finger_print").length,
        0,
      ),
    },
  };
}

/** Rekap penerapan dari pratinjau lengkap. */
function buildApplyResult(conversion: StoredConversion, scope: Scope, appliedAt: string, appliedBy: StoredConversion["applied_by"]): ApplyResult {
  const preview = computePreview(conversion, scope);
  const without = withoutFingerprint(conversion, preview.matches, scope);
  const superseded = conversion.superseded_id
    ? getFingerprintStore().conversions.find((item) => item.id === conversion.superseded_id) ?? null
    : null;
  const activeEmployees = MOCK_FP_EMPLOYEES.filter(
    (employee) => inGroup(employee.category, conversion.employee_category) && inScope(employee, conversion, scope),
  ).length;

  return {
    employees_filled: preview.summary.employees_filled,
    active_employees: activeEmployees,
    k_days: preview.summary.k_days,
    kept_days: preview.rows.reduce((sum, row) => sum + row.cells.filter((cell) => cell.flag === "from_mobile").length, 0),
    conflict_count: preview.summary.conflict_count,
    unknown_id_count: preview.matches.filter((match) => match.result === "unknown").length,
    without_data_count: without.without_data,
    superseded: superseded ? { id: superseded.id, file_name: superseded.file_name } : null,
    superseded_conversions: [conversion.superseded_id, ...(conversion.also_superseded_ids ?? [])]
      .map((supersededId) => getFingerprintStore().conversions.find((item) => item.id === supersededId))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .map((item) => ({ id: item.id, file_name: item.file_name })),
    applied_at: appliedAt,
    applied_by: appliedBy,
  };
}

/** Konversi awal yang sudah diterapkan tidak punya rekap tersimpan: dihitung sekali saat pertama dibaca. */
function ensureApplyResult(conversion: StoredConversion) {
  if (conversion.status !== "draft" && !conversion.apply_result && conversion.applied_at) {
    conversion.apply_result = buildApplyResult(conversion, null, conversion.applied_at, conversion.applied_by);
  }
}

// ---------------------------------------------------------------------------
// Bentuk respons
// ---------------------------------------------------------------------------

/** 5 tanggal pertama isi file mentah (5 baris pertama). */
function rawPreviewOf(conversion: StoredConversion): RawPreviewRow[] {
  const { first } = fileDays(conversion);
  return MOCK_MACHINE_ROWS.slice(0, 5).map((row) => {
    const scans = scansInRange(conversion, row);
    return {
      machine_id: row.machine_id,
      machine_name: row.machine_name,
      days: Array.from({ length: 5 }, (_, index) => scans[first + index] ?? []),
    };
  });
}

function toResource(conversion: StoredConversion, scope: Scope, detail = false): FingerprintConversion {
  ensureApplyResult(conversion);
  const matches = computeMatches(conversion, scope);
  const actionCount = matches.filter((match) => needsAction(match.result)).length;
  const withScan = MOCK_MACHINE_ROWS.map((row) => scansInRange(conversion, row));

  const resource: FingerprintConversion = {
    id: conversion.id,
    status: conversion.status,
    needs_action: conversion.status === "draft" && actionCount > 0,
    action_count: conversion.status === "draft" ? actionCount : 0,
    file_name: conversion.file_name,
    file_size: conversion.file_size,
    period: conversion.period,
    employee_category: conversion.employee_category,
    sub_unit: conversion.sub_unit,
    file_period_start: conversion.file_period_start,
    file_period_end: conversion.file_period_end,
    printed_at: conversion.printed_at,
    period_matches: conversion.file_period_start.slice(0, 7) === conversion.period,
    machine_id_count: MOCK_MACHINE_ROWS.length,
    ids_with_scan: withScan.filter((scans) => Object.keys(scans).length > 0).length,
    total_scans: withScan.reduce((sum, scans) => sum + Object.values(scans).reduce((total, times) => total + times.length, 0), 0),
    employees_filled: conversion.apply_result?.employees_filled ?? null,
    k_days: conversion.apply_result?.k_days ?? null,
    uploaded_by: conversion.uploaded_by,
    created_at: conversion.created_at,
    applied_at: conversion.applied_at,
    applied_by: conversion.applied_by,
  };

  if (detail) {
    resource.raw_preview = rawPreviewOf(conversion);
    resource.apply_result = conversion.status === "applied" ? conversion.apply_result : null;
  }
  return resource;
}

/** Konversi yang boleh dilihat user ini (Admin Sub Unit: subunitnya atau semua subunit). */
function visibleConversions(scope: Scope): StoredConversion[] {
  return getFingerprintStore().conversions.filter((item) => !scope || !item.sub_unit || item.sub_unit.id === scope);
}

function findConversion(id: string, scope: Scope): StoredConversion | null {
  return visibleConversions(scope).find((item) => item.id === id) ?? null;
}

const notFound = () => failure(404, "Konversi finger print tidak ditemukan.");

/** "2026-10" -> "Okt 2026". */
function shortPeriod(period: string): string {
  const [year, month] = period.split("-").map(Number);
  return `${MONTH_NAMES[month - 1].slice(0, 3)} ${year}`;
}

// ---------------------------------------------------------------------------
// Fungsi pengganti endpoint
// ---------------------------------------------------------------------------

/** Pengganti backend `GET /fingerprint-conversions?period=&employee_category=&page=`. */
export async function mockListConversions(query: Partial<ConversionListQuery>): Promise<MockResult<ConversionList>> {
  const scope = await currentMockSubUnitId();
  const period = query.period ?? "";
  const all = visibleConversions(scope)
    .filter((item) => item.period === period && (!query.employee_category || item.employee_category === query.employee_category))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const items = all.map((item) => toResource(item, scope));

  const applied = all.filter((item) => item.status === "applied");
  const latest = all.find((item) => item.status === "draft") ?? applied[0] ?? null;
  const latestMatches = latest ? computeMatches(latest, scope) : [];
  const activeEmployees = MOCK_FP_EMPLOYEES.filter(
    (employee) => employee.category !== "pkwt" && (!query.employee_category || inGroup(employee.category, query.employee_category)) && (!scope || employee.sub_unit_id === scope),
  );

  const page = Math.max(1, Number(query.page) || 1);
  const perPage = 10;
  return success("Riwayat konversi finger print", {
    kpi: {
      conversions: all.length,
      applied: applied.length,
      drafts: all.filter((item) => item.status === "draft").length,
      employees_filled: applied.reduce((sum, item) => sum + (item.apply_result?.employees_filled ?? 0), 0),
      active_employees: activeEmployees.length,
      mobile_only: activeEmployees.filter((employee) => employee.mobile && !MOCK_MACHINE_ROWS.some((row) => row.machine_id === employee.registration_number)).length,
      k_days: applied.reduce((sum, item) => sum + (item.apply_result?.k_days ?? 0), 0),
      needs_action: latestMatches.filter((match) => needsAction(match.result)).length,
      unknown_ids: latestMatches.filter((match) => match.result === "unknown").length,
      name_mismatches: latestMatches.filter((match) => match.result === "name_mismatch").length,
    },
    items: items.slice((page - 1) * perPage, page * perPage),
    meta: { page, per_page: perPage, total: items.length },
  });
}

/** Pengganti backend `GET /fingerprint-conversions/{id}`. */
export async function mockGetConversion(id: string): Promise<MockResult<FingerprintConversion | null>> {
  const scope = await currentMockSubUnitId();
  const conversion = findConversion(id, scope);
  if (!conversion) return notFound();
  return success("Detail konversi finger print", toResource(conversion, scope, true));
}

/** Rentang "Periode: dd/mm/yyyy ~ dd/mm/yyyy" dari isi CSV; null kalau tidak ada. */
function readCsvPeriod(text: string): { start: string; end: string; printed: string | null } | null {
  const match = /Periode:\s*(\d{2})\/(\d{2})\/(\d{4})\s*~\s*(\d{2})\/(\d{2})\/(\d{4})/.exec(text);
  if (!match) return null;
  const printed = /Dicetak:\s*(\d{2})\/(\d{2})\/(\d{4})/.exec(text);
  return {
    start: `${match[3]}-${match[2]}-${match[1]}`,
    end: `${match[6]}-${match[5]}-${match[4]}`,
    printed: printed ? `${printed[3]}-${printed[2]}-${printed[1]}` : null,
  };
}

/** Periode ("YYYY-MM") yang tersirat dari nama bulan di nama file; null kalau tidak ada / sama. */
function periodFromFileName(fileName: string, period: string): string | null {
  const lower = fileName.toLowerCase();
  const [year] = period.split("-");
  const yearInName = /(20\d{2})/.exec(fileName)?.[1] ?? year;
  const index = MONTH_NAMES.findIndex((name) => lower.includes(name.toLowerCase()));
  if (index < 0) return null;
  const found = `${yearInName}-${String(index + 1).padStart(2, "0")}`;
  return found === period ? null : found;
}

/** Pengganti backend `POST /fingerprint-conversions` (multipart). */
export async function mockUploadConversion(form: FormData): Promise<MockResult<FingerprintConversion | null>> {
  const scope = await currentMockSubUnitId();
  const actor = await currentMockActor();
  const store = getFingerprintStore();
  const file = form.get("file");
  const period = String(form.get("period") ?? "");
  const category = String(form.get("employee_category") ?? "") as ConversionCategory;
  const subUnitId = scope ?? (String(form.get("sub_unit_id") ?? "") || null);
  const replaceId = String(form.get("replace_conversion_id") ?? "") || null;

  // Isian dasar
  const errors: Record<string, string[]> = {};
  if (!(file instanceof File) || file.size === 0) errors.file = ["File finger print wajib dipilih."];
  if (!/^\d{4}-\d{2}$/.test(period)) errors.period = ["Periode wajib dipilih."];
  if (category !== "casual" && category !== "daily_worker" && category !== "all") errors.employee_category = ["Kelompok Daftar Hadir wajib dipilih."];
  if (Object.keys(errors).length || !(file instanceof File)) return failure(422, "Isian belum lengkap.", errors);

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return failure(422, "Format file tidak didukung.", { file: ["File harus berformat .xlsx, .xls, atau .csv."] });
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    return failure(422, "File terlalu besar.", { file: [`Ukuran file maksimal ${MAX_FILE_MB} MB.`] });
  }

  // Draf lama yang diganti: harus draf, periode & kelompok sama.
  if (replaceId) {
    const old = findConversion(replaceId, scope);
    if (!old || old.status !== "draft" || old.period !== period || old.employee_category !== category) {
      return conversionError("invalid_replace", "Draf konversi yang diganti tidak valid.");
    }
  }

  // Pengenal file & periode di file
  const lowerName = file.name.toLowerCase();
  const csvText = extension === "csv" ? await file.text() : null;
  if (lowerName.includes("salah") || lowerName.includes("bukan") || (csvText !== null && !csvText.includes("Daftar Catatan"))) {
    return conversionError(
      "file_not_recognized",
      'Isi file bukan laporan finger print: tidak ditemukan judul "Daftar Catatan", kolom No & Nama, dan kolom tanggal 1–31.',
    );
  }

  const lastDay = new Date(Number(period.slice(0, 4)), Number(period.slice(5, 7)), 0).getDate();
  let range = { start: `${period}-01`, end: `${period}-${lastDay}`, printed: `${period}-${lastDay}` as string | null };
  if (csvText !== null) {
    const csvRange = readCsvPeriod(csvText);
    if (!csvRange) return conversionError("file_not_recognized", 'Baris "Periode:" tidak ditemukan di file.');
    range = csvRange;
  }
  const otherPeriod = csvText !== null ? null : periodFromFileName(file.name, period);
  const filePeriod = otherPeriod ?? range.start.slice(0, 7);
  if (filePeriod !== period || range.end.slice(0, 7) !== period) {
    return conversionError("period_mismatch", "Tanggal di file tidak berada di dalam periode terpilih.", filePeriod);
  }

  if (replaceId) {
    store.conversions = store.conversions.filter((item) => item.id !== replaceId);
    delete store.files[replaceId];
  }

  const subUnit = subUnitId
    ? MOCK_FP_EMPLOYEES.find((employee) => employee.sub_unit_id === subUnitId)
    : null;
  const conversion: StoredConversion = {
    id: createFingerprintId("fpc"),
    status: "draft",
    file_name: file.name,
    file_size: file.size,
    period,
    employee_category: category,
    sub_unit: subUnitId ? { id: subUnitId, name: subUnit ? `Agrowisata ${subUnit.sub_unit_name}` : subUnitId } : null,
    file_period_start: range.start,
    file_period_end: range.end,
    printed_at: range.printed,
    uploaded_by: { id: actor.id, name: actor.name },
    created_at: new Date().toISOString(),
    applied_at: null,
    applied_by: null,
    apply_result: null,
    superseded_id: null,
  };
  store.conversions.unshift(conversion);
  store.files[conversion.id] = { bytes: await file.arrayBuffer(), content_type: file.type || "application/octet-stream" };
  recordAuditLog(actor, { action: "diunggah", entity_type: "konversi-finger-print", entity_id: conversion.id, entity_label: file.name });

  return success("File finger print berhasil dibaca.", toResource(conversion, scope, true), 201);
}

/** Pengganti backend `GET /fingerprint-conversions/{id}/matches`. */
export async function mockConversionMatches(id: string): Promise<MockResult<MatchList | null>> {
  const scope = await currentMockSubUnitId();
  const conversion = findConversion(id, scope);
  if (!conversion) return notFound();

  const matches = computeMatches(conversion, scope);
  const count = (result: MatchResult) => matches.filter((match) => match.result === result).length;
  const rows: MatchRow[] = matches.map((match) => ({
    machine_id: match.row.machine_id,
    machine_name: match.row.machine_name,
    employee: match.employee && match.result !== "unknown" ? toMatchEmployee(match.employee) : null,
    scan_days: match.scanDays,
    result: match.result,
  }));

  return success("Hasil pencocokan ID mesin", {
    summary: {
      auto_count: count("auto_registration") + count("saved_mapping"),
      saved_mapping_count: count("saved_mapping"),
      name_mismatch_count: count("name_mismatch"),
      unknown_count: count("unknown"),
      ignored_count: count("ignored"),
      skipped_no_scan_count: count("skipped_no_scan"),
      skipped_not_in_category_count: count("skipped_not_in_category"),
      skipped_out_of_scope_count: count("skipped_out_of_scope"),
      without_fingerprint: withoutFingerprint(conversion, matches, scope),
    },
    rows,
  });
}

/** Saran karyawan aktif (dalam jangkauan) untuk sebuah nama di mesin, dipakai juga oleh Pemetaan ID Mesin. */
export function suggestEmployees(
  machineName: string,
  search: string,
  filter: (employee: MockFpEmployee) => boolean,
): EmployeeSuggestion[] {
  const keyword = search.trim().toLowerCase();
  return MOCK_FP_EMPLOYEES.filter(filter)
    .filter((employee) => !keyword || employee.name.toLowerCase().includes(keyword) || employee.registration_number.includes(keyword))
    .map((employee) => ({ employee: toMatchEmployee(employee), similarity: nameSimilarity(machineName, employee.name) }))
    .filter((item) => keyword || item.similarity >= 20)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, keyword ? 10 : 5);
}

/** Pengganti backend `GET /fingerprint-conversions/{id}/suggestions?machine_id=&search=`. */
export async function mockConversionSuggestions(id: string, machineId: string, search: string): Promise<MockResult<EmployeeSuggestion[] | null>> {
  const scope = await currentMockSubUnitId();
  const conversion = findConversion(id, scope);
  if (!conversion) return notFound();

  const row = MOCK_MACHINE_ROWS.find((item) => item.machine_id === machineId);
  const filter = (employee: MockFpEmployee) => inGroup(employee.category, conversion.employee_category) && inScope(employee, conversion, scope);
  return success("Saran karyawan", suggestEmployees(row?.machine_name ?? "", search, filter));
}

/** Pengganti backend `GET /fingerprint-conversions/{id}/preview`. */
export async function mockConversionPreview(id: string, query: PreviewQuery): Promise<MockResult<PreviewResult | null>> {
  const scope = await currentMockSubUnitId();
  const conversion = findConversion(id, scope);
  if (!conversion) return notFound();

  const preview = computePreview(conversion, scope);
  const keyword = (query.search ?? "").trim().toLowerCase();
  const subUnitId = query.sub_unit_id ?? "";
  const rows = preview.rows.filter((row) => {
    if (keyword && !row.employee.name.toLowerCase().includes(keyword) && !row.employee.registration_number.includes(keyword)) return false;
    if (subUnitId && MOCK_FP_EMPLOYEES.find((item) => item.id === row.employee.id)?.sub_unit_id !== subUnitId) return false;
    if (query.flag && !row.cells.some((cell) => cell.flag === query.flag)) return false;
    return true;
  });

  const page = Math.max(1, Number(query.page) || 1);
  const perPage = Math.max(1, Number(query.per_page) || 8);
  return success("Pratinjau Daftar Hadir", {
    summary: preview.summary,
    dates: datesOfPeriod(conversion.period),
    rows: rows.slice((page - 1) * perPage, page * perPage),
    meta: { page, per_page: perPage, total: rows.length },
  });
}

/** Pengganti backend `POST /fingerprint-conversions/{id}/apply`. */
export async function mockApplyConversion(id: string): Promise<MockResult<ApplyResult | null>> {
  const scope = await currentMockSubUnitId();
  const actor = await currentMockActor();
  const store = getFingerprintStore();
  const conversion = findConversion(id, scope);
  if (!conversion) return notFound();
  if (conversion.status !== "draft") return failure(422, "Hanya draf konversi yang bisa diterapkan.");

  // Konversi lama yang diterapkan untuk periode, kelompok, dan subunit yang sama menjadi Tergantikan.
  const previousAll = store.conversions.filter(
    (item) =>
      item.id !== conversion.id &&
      item.status === "applied" &&
      item.period === conversion.period &&
      covers(conversion.employee_category, item.employee_category) &&
      (item.sub_unit?.id ?? null) === (conversion.sub_unit?.id ?? null),
  );
  for (const item of previousAll) {
    ensureApplyResult(item);
    item.status = "superseded";
  }
  const previous = previousAll[0];

  const appliedAt = new Date().toISOString();
  const appliedBy = { id: actor.id, name: actor.name };
  conversion.superseded_id = previous?.id ?? null;
  conversion.also_superseded_ids = previousAll.slice(1).map((item) => item.id);
  conversion.status = "applied";
  conversion.applied_at = appliedAt;
  conversion.applied_by = appliedBy;
  conversion.apply_result = buildApplyResult(conversion, scope, appliedAt, appliedBy);

  recordAuditLog(actor, {
    action: "diubah",
    entity_type: "konversi-finger-print",
    entity_id: conversion.id,
    entity_label: `${conversion.file_name} diterapkan ke Daftar Hadir ${shortPeriod(conversion.period)}`,
  });
  return success(`Daftar Hadir ${shortPeriod(conversion.period)} diperbarui.`, conversion.apply_result);
}

/** Pengganti backend `POST /fingerprint-conversions/{id}/cancel-apply`. */
export async function mockCancelApplyConversion(id: string): Promise<MockResult<CancelApplyResult | null>> {
  const scope = await currentMockSubUnitId();
  const actor = await currentMockActor();
  const store = getFingerprintStore();
  const conversion = findConversion(id, scope);
  if (!conversion) return notFound();
  if (conversion.status !== "applied") return failure(422, "Konversi ini belum diterapkan.");

  const restored = conversion.apply_result?.k_days ?? 0;
  const reactivated = conversion.superseded_id ? store.conversions.find((item) => item.id === conversion.superseded_id) ?? null : null;
  if (reactivated) reactivated.status = "applied";
  const reactivatedAll = reactivated ? [reactivated] : [];
  for (const otherId of conversion.also_superseded_ids ?? []) {
    const other = store.conversions.find((item) => item.id === otherId);
    if (other) {
      other.status = "applied";
      reactivatedAll.push(other);
    }
  }
  conversion.also_superseded_ids = [];

  conversion.status = "draft";
  conversion.applied_at = null;
  conversion.applied_by = null;
  conversion.apply_result = null;
  conversion.superseded_id = null;

  recordAuditLog(actor, {
    action: "diubah",
    entity_type: "konversi-finger-print",
    entity_id: conversion.id,
    entity_label: `Penerapan ${conversion.file_name} dibatalkan`,
  });
  return success("Penerapan dibatalkan. Daftar Hadir dipulihkan.", {
    restored_days: restored,
    skipped_days: 0,
    reactivated: reactivated ? { id: reactivated.id, file_name: reactivated.file_name } : null,
    reactivated_conversions: reactivatedAll.map((item) => ({ id: item.id, file_name: item.file_name })),
  });
}

/** Pengganti backend `GET /fingerprint-conversions/{id}/export`: Excel hanya dibuat backend. */
export function mockExportConversion(): MockResult<null> {
  return backendOnly();
}

/** File yang dikirim sebagai unduhan (bukan JSON). */
export interface MockFile {
  bytes: ArrayBuffer | string;
  content_type: string;
  file_name: string;
}

/** Pengganti backend `GET /fingerprint-conversions/{id}/original-file`. */
export async function mockConversionOriginalFile(id: string): Promise<MockResult<null> | MockFile> {
  const scope = await currentMockSubUnitId();
  const conversion = findConversion(id, scope);
  if (!conversion) return notFound();

  const file = getFingerprintStore().files[id];
  if (!file) return failure(404, "File asli konversi contoh tidak tersedia di mode mock. Unggah file baru untuk mencobanya.");
  return { bytes: file.bytes, content_type: file.content_type, file_name: conversion.file_name };
}

/** Pengganti backend `GET /fingerprint-conversions/sample-file`: CSV laporan "Daftar Catatan" Oktober 2026. */
export function mockConversionSampleFile(): MockFile {
  const period = "2026-10";
  const dates = datesOfPeriod(period);
  const quote = (text: string) => `"${text.replace(/"/g, '""')}"`;
  const lines = [
    "Daftar Catatan",
    `Periode: 01/10/2026 ~ 31/10/2026,${dates.map(() => "").join(",")}Dicetak: 31/10/2026`,
    ["No", "Nama", ...dates.map((date) => String(Number(date.slice(8, 10))))].join(","),
    ["", "", ...dates.map((date) => new Date(date).toLocaleDateString("id-ID", { weekday: "short" }).slice(0, 3))].join(","),
    ...MOCK_MACHINE_ROWS.map((row) => {
      const scans = scansOf(row, period);
      return [row.machine_id, quote(row.machine_name), ...dates.map((_, index) => quote((scans[index + 1] ?? []).join("\n")))].join(",");
    }),
  ];
  return { bytes: lines.join("\r\n"), content_type: "text/csv; charset=utf-8", file_name: "Contoh File Finger Print.csv" };
}

// ---------------------------------------------------------------------------
// Pengaturan aturan konversi
// ---------------------------------------------------------------------------

/** Pengganti backend `GET /fingerprint-conversion-settings`. */
export function mockGetConversionSettings(): MockResult<ConversionSettings> {
  return success("Pengaturan konversi finger print", getFingerprintStore().settings);
}

/** Pengganti backend `PUT /fingerprint-conversion-settings`. */
export async function mockUpdateConversionSettings(payload: Partial<ConversionSettingsPayload>): Promise<MockResult<ConversionSettings | null>> {
  if (typeof payload.night_shift_carry_over !== "boolean") {
    return failure(422, "Isian belum benar.", { night_shift_carry_over: ["Pilih menyala atau mati."] });
  }

  // Hanya Superadmin (keputusan owner 30 Nov 2026): Admin Sub Unit ditolak.
  if ((await currentMockSubUnitId()) !== null) {
    return failure(403, "Hanya Superadmin yang bisa mengubah aturan konversi finger print.");
  }

  const actor = await currentMockActor();
  const store = getFingerprintStore();
  store.settings = {
    night_shift_carry_over: payload.night_shift_carry_over,
    updated_by: { id: actor.id, name: actor.name },
    updated_at: new Date().toISOString(),
  };
  recordAuditLog(actor, { action: "diubah", entity_type: "pengaturan-finger-print", entity_id: null, entity_label: "Aturan Konversi Finger Print" });
  return success("Pengaturan konversi disimpan.", store.settings);
}
