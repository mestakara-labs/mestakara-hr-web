/**
 * PENYIMPANAN MOCK KONVERSI FINGER PRINT: konversi, file asli, pemetaan ID mesin, riwayat pemetaan, pengaturan.
 *
 * Disimpan di `globalThis` (sama seperti organization-store) supaya semua route handler memakai data yang sama
 * selama development. Data awal meniru desain: Riwayat Konversi Oktober & September 2026, dua pemetaan manual.
 */
import type {
  ApplyResult,
  ConversionCategory,
  ConversionSettings,
  ConversionStatus,
  MappingHistoryEntry,
  MatchMethod,
} from "@/features/konversi-finger-print";

import { SUB_UNIT_IDS } from "../organization/placements";

/** Satu konversi di penyimpanan mock. */
export interface StoredConversion {
  id: string;
  status: ConversionStatus;
  file_name: string;
  file_size: number;
  period: string;
  employee_category: ConversionCategory;
  sub_unit: { id: string; name: string } | null;
  file_period_start: string;
  file_period_end: string;
  printed_at: string | null;
  uploaded_by: { id: string | null; name: string } | null;
  created_at: string;
  applied_at: string | null;
  applied_by: { id: string | null; name: string } | null;
  /** Diisi saat diterapkan; konversi awal yang sudah diterapkan diisi saat pertama kali dibaca */
  apply_result: ApplyResult | null;
  /** Konversi yang digantikan saat konversi ini diterapkan (dipulihkan saat penerapan dibatalkan) */
  superseded_id: string | null;
  /** Konversi lain yang ikut digantikan (konversi "Semua karyawan" bisa menggantikan Casual DAN Daily Worker) */
  also_superseded_ids?: string[];
}

/** Satu pemetaan ID mesin di penyimpanan mock. */
export interface StoredMapping {
  id: string;
  machine_id: string;
  machine_name: string;
  employee_id: string | null;
  match_method: MatchMethod;
  created_by: { id: string | null; name: string } | null;
  created_at: string;
  origin_conversion: { id: string; label: string } | null;
}

/** File asli yang diunggah (hanya untuk konversi yang diunggah selama mock berjalan). */
export interface StoredFile {
  bytes: ArrayBuffer;
  content_type: string;
}

interface FingerprintStore {
  version: number;
  conversions: StoredConversion[];
  files: Record<string, StoredFile>;
  mappings: StoredMapping[];
  /** Riwayat per id pemetaan (terbaru di depan) */
  history: Record<string, MappingHistoryEntry[]>;
  settings: ConversionSettings;
}

/** Naikkan angka ini kalau bentuk data awal berubah, supaya penyimpanan lama diganti. */
const STORE_VERSION = 1;

const RINA = { id: "mock-rina", name: "Rina Admin" };
const DEWI = { id: "mock-dewi", name: "Dewi Admin" };

const MB = 1024 * 1024;

function seedConversions(): StoredConversion[] {
  const october = { period: "2026-10", file_period_start: "2026-10-01", file_period_end: "2026-10-31", printed_at: "2026-10-31" };
  const september = { period: "2026-09", file_period_start: "2026-09-01", file_period_end: "2026-09-30", printed_at: "2026-09-30" };
  const base = { employee_category: "casual" as const, sub_unit: null, apply_result: null, superseded_id: null };

  return [
    {
      ...base, ...october, id: "fpc-okt-draf", status: "draft", file_name: "Finger Print Oktober 2026.xlsx", file_size: Math.round(0.6 * MB),
      uploaded_by: RINA, created_at: "2026-11-30T06:40:00.000Z", applied_at: null, applied_by: null,
    },
    {
      ...base, ...october, id: "fpc-okt-gm", status: "applied", file_name: "FP Gunung Mas Okt 2026.xlsx", file_size: Math.round(0.5 * MB),
      uploaded_by: RINA, created_at: "2026-11-03T01:55:00.000Z", applied_at: "2026-11-03T02:10:00.000Z", applied_by: RINA,
      superseded_id: "fpc-okt-lama",
    },
    {
      ...base, ...october, id: "fpc-okt-lama", status: "superseded", file_name: "FP Gunung Mas Okt 2026 (lama).xlsx", file_size: Math.round(0.5 * MB),
      uploaded_by: RINA, created_at: "2026-11-02T09:10:00.000Z", applied_at: "2026-11-02T09:20:00.000Z", applied_by: RINA,
    },
    {
      ...base, ...september, id: "fpc-sep-gm", status: "applied", file_name: "FP Gunung Mas Sep 2026.xlsx", file_size: Math.round(0.5 * MB),
      uploaded_by: DEWI, created_at: "2026-10-02T02:20:00.000Z", applied_at: "2026-10-02T02:35:00.000Z", applied_by: DEWI,
    },
    {
      ...base, ...september, id: "fpc-sep-dw", status: "applied", employee_category: "daily_worker", file_name: "FP Malabar Sep 2026.xls",
      file_size: Math.round(0.1 * MB), sub_unit: { id: SUB_UNIT_IDS.malabar, name: "Agrowisata Malabar" },
      uploaded_by: DEWI, created_at: "2026-10-02T02:05:00.000Z", applied_at: "2026-10-02T02:15:00.000Z", applied_by: DEWI,
    },
  ];
}

function seedMappings(): { mappings: StoredMapping[]; history: Record<string, MappingHistoryEntry[]> } {
  const mappings: StoredMapping[] = [
    {
      id: "fpm-0457", machine_id: "0457", machine_name: "ASEP SAEPUL ROH", employee_id: "fp-7712", match_method: "manual_picked",
      created_by: RINA, created_at: "2026-11-03T01:50:00.000Z", origin_conversion: { id: "fpc-okt-gm", label: "konversi Okt 2026" },
    },
    {
      id: "fpm-2290", machine_id: "2290", machine_name: "DEDEN S", employee_id: "fp-2209", match_method: "manual_picked",
      created_by: DEWI, created_at: "2026-10-02T02:10:00.000Z", origin_conversion: { id: "fpc-sep-gm", label: "konversi Sep 2026" },
    },
  ];
  const history: Record<string, MappingHistoryEntry[]> = {
    "fpm-0457": [
      {
        id: "fph-1", action: "created", description: "Dipetakan ke Asep Saepul Rohman (7712)",
        origin: { id: "fpc-okt-gm", label: "konversi Okt 2026" }, actor: RINA, created_at: "2026-11-03T01:50:00.000Z",
      },
    ],
    "fpm-2290": [
      {
        id: "fph-2", action: "created", description: "Dipetakan ke Deden Sopandi (2209)",
        origin: { id: "fpc-sep-gm", label: "konversi Sep 2026" }, actor: DEWI, created_at: "2026-10-02T02:10:00.000Z",
      },
    ],
  };
  return { mappings, history };
}

const globalForMock = globalThis as typeof globalThis & { mockFingerprintStore?: FingerprintStore };

/** Ambil penyimpanan; diisi data awal saat pertama kali dipanggil atau saat versinya berubah. */
export function getFingerprintStore(): FingerprintStore {
  const current = globalForMock.mockFingerprintStore;
  if (current && current.version === STORE_VERSION) return current;

  const { mappings, history } = seedMappings();
  const fresh: FingerprintStore = {
    version: STORE_VERSION,
    conversions: seedConversions(),
    files: {},
    mappings,
    history,
    settings: { night_shift_carry_over: true, updated_by: null, updated_at: null },
  };
  globalForMock.mockFingerprintStore = fresh;
  return fresh;
}

/** Id baru, mis. "fpc-1a2b3c4d". */
export function createFingerprintId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
