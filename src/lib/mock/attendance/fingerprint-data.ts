/**
 * DATA CONTOH (MOCK) KONVERSI FINGER PRINT: karyawan, baris file mesin, jam scan, dan absensi yang sudah ada.
 *
 * Meniru generator desain (design/hr-web-admin-generator/modules/09-konversi-finger-print.mjs): nama fiktif,
 * pola scan meniru file asli. Semua data DETERMINISTIK (acak dengan seed), jadi setiap kali dibuka hasilnya sama.
 *
 *   MOCK_FP_EMPLOYEES   karyawan Casual / Daily Worker / PKWT yang dikenal sistem
 *   MOCK_MACHINE_ROWS   baris file ekspor mesin ("No" = ID mesin, "Nama" dipotong 15 huruf)
 *   scansOf(row, period)        jam scan per tanggal dari mesin
 *   existingDayOf(emp, date)    kode yang SUDAH ADA di Daftar Hadir (jadwal libur, aplikasi mobile, pengajuan)
 */
import { SUB_UNIT_IDS } from "../organization/placements";

/** Kelompok karyawan di mock. PKWT tidak punya Daftar Hadir harian (selalu dilewati). */
export type MockFpCategory = "casual" | "daily_worker" | "pkwt";

export interface MockFpEmployee {
  id: string;
  name: string;
  registration_number: string;
  employment_status: string;
  category: MockFpCategory;
  sub_unit_id: string;
  sub_unit_name: string;
  position_name: string;
  cost_center_code: string;
  cost_center_description: string;
  /** Pola acak jadwal libur & pengajuan */
  seed: number;
  /** Sebagian hari sudah diisi dari aplikasi mobile */
  mobile?: boolean;
}

/** Satu baris file mesin. */
export interface MockMachineRow {
  machine_id: string;
  machine_name: string;
  /** Pola acak jam scan */
  seed: number;
  /** Tidak ada scan sama sekali di file */
  no_scan?: boolean;
  /** Pola shift siang/malam (pulang lewat tengah malam) */
  night_shift?: boolean;
}

const GM = { sub_unit_id: SUB_UNIT_IDS.gunungMas, sub_unit_name: "Gunung Mas" };
const MAL = { sub_unit_id: SUB_UNIT_IDS.malabar, sub_unit_name: "Malabar" };
const RCB = { sub_unit_id: SUB_UNIT_IDS.rancabali, sub_unit_name: "Rancabali" };

/** Karyawan contoh. Id diawali "fp-" supaya tidak bentrok dengan data karyawan mock lain. */
export const MOCK_FP_EMPLOYEES: MockFpEmployee[] = [
  { id: "fp-1288", name: "Siti Rahmawati", registration_number: "1288", employment_status: "Casual Harian", category: "casual", ...GM, position_name: "Ticketing Gate 1", cost_center_code: "4A44AGR007", cost_center_description: "Tiket & Parkir", seed: 3 },
  { id: "fp-1342", name: "Ahmad Fauzi", registration_number: "1342", employment_status: "Casual Harian", category: "casual", ...GM, position_name: "Operator Wahana", cost_center_code: "4A44AGR006", cost_center_description: "Wahana", seed: 7 },
  { id: "fp-2715", name: "Siti Nurhaliza", registration_number: "2715", employment_status: "Casual Bulanan", category: "casual", ...GM, position_name: "Barista", cost_center_code: "4A44AGR002", cost_center_description: "F&B", seed: 11 },
  { id: "fp-3104", name: "Dedi Kurniawan", registration_number: "3104", employment_status: "Casual Harian", category: "casual", ...MAL, position_name: "Pemandu Tea Walk", cost_center_code: "4A44AGR007", cost_center_description: "Tiket & Parkir", seed: 5 },
  { id: "fp-4420", name: "Rina Marlina", registration_number: "4420", employment_status: "Casual Harian", category: "casual", ...GM, position_name: "House Keeping Glamping", cost_center_code: "4A44AGR001", cost_center_description: "Kamar", seed: 13, mobile: true },
  { id: "fp-5071", name: "Rudi Hartanto", registration_number: "5071", employment_status: "Casual Bulanan", category: "casual", ...RCB, position_name: "Sarpras (Instalasi Air)", cost_center_code: "4A44UOV003", cost_center_description: "By SDM OVH PKWT", seed: 17 },
  { id: "fp-6188", name: "Yanti Susanti Dewi", registration_number: "6188", employment_status: "Casual Harian", category: "casual", ...GM, position_name: "Ticketing Tea Zone", cost_center_code: "4A44AGR008", cost_center_description: "EO", seed: 19 },
  { id: "fp-7712", name: "Asep Saepul Rohman", registration_number: "7712", employment_status: "Casual Harian", category: "casual", ...GM, position_name: "Cleaning Service", cost_center_code: "4A44AGR007", cost_center_description: "Tiket & Parkir", seed: 23 },
  { id: "fp-1541", name: "Heri Kasrian", registration_number: "1541", employment_status: "Casual Harian", category: "casual", ...GM, position_name: "Kebersihan", cost_center_code: "4A44AGR007", cost_center_description: "Tiket & Parkir", seed: 29 },
  { id: "fp-1415", name: "Hery Kusnadi", registration_number: "1415", employment_status: "Casual Harian", category: "casual", ...GM, position_name: "Wahana", cost_center_code: "4A44AGR006", cost_center_description: "Wahana", seed: 31 },
  { id: "fp-2209", name: "Deden Sopandi", registration_number: "2209", employment_status: "Casual Harian", category: "casual", ...MAL, position_name: "Wahana", cost_center_code: "4A44AGR006", cost_center_description: "Wahana", seed: 41 },
  { id: "fp-5530", name: "Neng Sumarni", registration_number: "5530", employment_status: "Casual Harian", category: "casual", ...GM, position_name: "F&B Resto", cost_center_code: "4A44AGR002", cost_center_description: "F&B", seed: 43 },
  { id: "fp-6021", name: "Ujang Supriatna", registration_number: "6021", employment_status: "Casual Bulanan", category: "casual", ...RCB, position_name: "Pemandu Wisata", cost_center_code: "4A44AGR007", cost_center_description: "Tiket & Parkir", seed: 47 },
  // Karyawan Casual tanpa ID di file: satu sudah punya absen mobile, satu tanpa data sama sekali.
  { id: "fp-3301", name: "Lilis Suryani", registration_number: "3301", employment_status: "Casual Harian", category: "casual", ...GM, position_name: "Ticketing Gate 2", cost_center_code: "4A44AGR007", cost_center_description: "Tiket & Parkir", seed: 51, mobile: true },
  { id: "fp-3302", name: "Cecep Hidayat", registration_number: "3302", employment_status: "Casual Harian", category: "casual", ...GM, position_name: "Parkir", cost_center_code: "4A44AGR007", cost_center_description: "Tiket & Parkir", seed: 53 },
  // Daily Worker
  { id: "fp-8101", name: "Agus Salim", registration_number: "8101", employment_status: "Daily Worker", category: "daily_worker", ...MAL, position_name: "Pemetik Teh", cost_center_code: "4A44AGR009", cost_center_description: "Kebun Wisata", seed: 57 },
  { id: "fp-8102", name: "Endang Kosasih", registration_number: "8102", employment_status: "Daily Worker", category: "daily_worker", ...MAL, position_name: "Pemetik Teh", cost_center_code: "4A44AGR009", cost_center_description: "Kebun Wisata", seed: 59 },
  { id: "fp-8103", name: "Iwan Setiawan", registration_number: "8103", employment_status: "Daily Worker", category: "daily_worker", ...GM, position_name: "Tukang Kebun", cost_center_code: "4A44AGR009", cost_center_description: "Kebun Wisata", seed: 61 },
  // Bukan karyawan Casual / DW (PKWT) -> selalu dilewati
  { id: "fp-1462", name: "Dede Warsono", registration_number: "1462", employment_status: "Karyawan PKWT", category: "pkwt", ...GM, position_name: "Teknisi", cost_center_code: "4A44UOV003", cost_center_description: "By SDM OVH PKWT", seed: 37 },
];

/** Isi file mesin contoh (urut seperti di file). */
export const MOCK_MACHINE_ROWS: MockMachineRow[] = [
  { machine_id: "1288", machine_name: "SITI RAHMAWATI", seed: 3 },
  { machine_id: "1342", machine_name: "AHMAD FAUZI", seed: 7, night_shift: true },
  { machine_id: "2715", machine_name: "SITI NURHALIZA", seed: 11 },
  { machine_id: "3104", machine_name: "DEDI KURNIAWAN", seed: 5 },
  { machine_id: "4420", machine_name: "RINA MARLINA", seed: 13 },
  { machine_id: "5071", machine_name: "RUDI HARTONO", seed: 17 },
  { machine_id: "6188", machine_name: "YANTI SUSANTI", seed: 19 },
  { machine_id: "0457", machine_name: "ASEP SAEPUL ROH", seed: 23 },
  { machine_id: "1514", machine_name: "HERI KASRI", seed: 29 },
  { machine_id: "1415", machine_name: "HERY KUSNADI", seed: 31 },
  { machine_id: "2290", machine_name: "DEDEN S", seed: 41 },
  { machine_id: "5530", machine_name: "NENG SUMARNI", seed: 43 },
  { machine_id: "6021", machine_name: "UJANG SUPRIATNA", seed: 47 },
  { machine_id: "1462", machine_name: "DEDE WARSONO", seed: 37 },
  { machine_id: "9001", machine_name: "TAMU VENDOR", seed: 67 },
  { machine_id: "8101", machine_name: "AGUS SALIM", seed: 57 },
  { machine_id: "8102", machine_name: "ENDANG KOSASIH", seed: 59 },
  { machine_id: "8103", machine_name: "IWAN SETIAWAN", seed: 61 },
  { machine_id: "1101", machine_name: "SUTISNA", seed: 71, no_scan: true },
  { machine_id: "1102", machine_name: "MAMAN SURYAMAN", seed: 73, no_scan: true },
  { machine_id: "2203", machine_name: "OKA PRATAMA", seed: 79, no_scan: true },
];

// ---------------------------------------------------------------------------
// Alat bantu tanggal & acak
// ---------------------------------------------------------------------------

/** Jumlah hari periode "YYYY-MM". */
export function daysInPeriod(period: string): number {
  const [year, month] = period.split("-").map(Number);
  return new Date(year, month, 0).getDate();
}

/** Semua tanggal periode, "YYYY-MM-DD". */
export function datesOfPeriod(period: string): string[] {
  return Array.from({ length: daysInPeriod(period) }, (_, index) => `${period}-${String(index + 1).padStart(2, "0")}`);
}

/** Pembangkit acak sederhana yang hasilnya selalu sama untuk seed yang sama (0 <= x < 1). */
function seeded(seed: number): () => number {
  let state = (seed * 9301 + 49297) % 233280;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}

/** Nomor bulan periode, supaya pola tiap bulan sedikit berbeda. */
function monthNumber(period: string): number {
  const [year, month] = period.split("-").map(Number);
  return year * 12 + month;
}

/** Menit -> "HH:MM". */
function toTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Hari libur jadwal untuk pola seed ini (sekitar 1 dari 7 hari). */
function isOffDay(seed: number, day: number): boolean {
  return (day + seed) % 7 === 0;
}

// ---------------------------------------------------------------------------
// Jam scan dari mesin
// ---------------------------------------------------------------------------

/**
 * Jam scan per tanggal (kunci = nomor tanggal 1..31) untuk satu baris mesin pada periode itu.
 * Pola: libur ~1 hari/minggu; ~7% hari kerja tanpa scan; ~10% scan tunggal; sebagian kecil 3 scan.
 * Shift malam: masuk ±14.00, pulang ±23.15; tiap tanggal kelipatan 5 pulang lewat tengah malam (scan 00.0x di tanggal berikutnya).
 */
export function scansOf(row: MockMachineRow, period: string): Record<number, string[]> {
  const result: Record<number, string[]> = {};
  if (row.no_scan) return result;

  const random = seeded(row.seed + monthNumber(period) * 7);
  const lastDay = daysInPeriod(period);
  const add = (day: number, time: string) => {
    if (day < 1 || day > lastDay) return;
    (result[day] ??= []).push(time);
  };

  for (let day = 1; day <= lastDay; day++) {
    const x = random();
    const jitter = Math.floor(random() * 25);
    if (isOffDay(row.seed, day) || x < 0.07) continue;

    if (row.night_shift) {
      add(day, toTime(13 * 60 + 40 + jitter));
      if (x < 0.17) continue; // scan tunggal
      if (day % 5 === 0) add(day + 1, toTime(jitter % 8)); // pulang lewat tengah malam -> 00.0x besok
      else add(day, toTime(23 * 60 + 5 + jitter));
      continue;
    }

    add(day, toTime(6 * 60 + 40 + jitter));
    if (x < 0.17) continue; // scan tunggal
    if (x > 0.95) add(day, toTime(12 * 60 + (jitter % 15)));
    add(day, toTime(14 * 60 + (jitter % 15)));
  }

  for (const times of Object.values(result)) times.sort();
  return result;
}

// ---------------------------------------------------------------------------
// Absensi yang sudah ada sebelum konversi
// ---------------------------------------------------------------------------

/** Kode yang sudah ada di Daftar Hadir satu tanggal. */
export interface ExistingDay {
  code: string;
  /** "schedule" = libur dari jadwal; "mobile"; "leave_request" = pengajuan disetujui; "manual" = koreksi admin */
  source: "schedule" | "mobile" | "leave_request" | "manual";
}

/**
 * Kode yang sudah ada untuk karyawan pada tanggal itu, atau null:
 *   - libur jadwal (L) ~1 hari/minggu,
 *   - karyawan `mobile`: sekitar 2 dari 3 hari kerja sudah K dari aplikasi mobile,
 *   - sesekali I/S dari pengajuan, atau koreksi manual.
 */
export function existingDayOf(employee: MockFpEmployee, date: string): ExistingDay | null {
  const day = Number(date.slice(8, 10));
  const random = seeded(employee.seed * 31 + monthNumber(date.slice(0, 7)) + day * 13);
  const x = random();

  if (isOffDay(employee.seed, day)) return { code: "L", source: "schedule" };
  if (employee.mobile && (day * employee.seed) % 3 !== 0) return { code: "K", source: "mobile" };
  if (x > 0.96) return { code: employee.seed % 3 ? "S" : "I", source: "leave_request" };
  if (x < 0.015) return { code: "S", source: "manual" };
  return null;
}

/** Nama seperti tertulis di mesin: huruf besar, dipotong 15 huruf. */
export function machineNameOf(name: string): string {
  return name.toUpperCase().slice(0, 15).trim();
}

/** Status kepegawaian sebagai label MatchEmployee. */
export function toMatchEmployee(employee: MockFpEmployee) {
  return {
    id: employee.id,
    name: employee.name,
    registration_number: employee.registration_number,
    employment_status: employee.employment_status,
    sub_unit_name: employee.sub_unit_name,
    position_name: employee.position_name,
    // Jabatan karyawan casual di data contoh ini tidak punya keterangan.
    position_description: null,
  };
}

/**
 * Kemiripan dua nama (0–100) dengan koefisien Dice atas pasangan huruf (bigram).
 * "HERI KASRI" vs "Heri Kasrian" -> ±90.
 */
export function nameSimilarity(a: string, b: string): number {
  const bigrams = (text: string) => {
    const clean = text.toUpperCase().replace(/[^A-Z]/g, "");
    const list: string[] = [];
    for (let i = 0; i < clean.length - 1; i++) list.push(clean.slice(i, i + 2));
    return list;
  };
  const left = bigrams(a);
  const right = bigrams(b);
  if (!left.length || !right.length) return 0;

  const pool = [...right];
  let shared = 0;
  for (const item of left) {
    const index = pool.indexOf(item);
    if (index >= 0) {
      shared++;
      pool.splice(index, 1);
    }
  }
  return Math.round(((2 * shared) / (left.length + right.length)) * 100);
}
