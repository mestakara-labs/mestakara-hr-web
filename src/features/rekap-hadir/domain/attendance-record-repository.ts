/**
 * KONTRAK DATA REKAP DAFTAR HADIR.
 *
 *   Presentation ──► AttendanceRecordRepository (di sini) ◄── attendance-record-api-repository
 *
 * AMBIL data -> isi `data`; gagal -> melempar ApiError.
 * Tinjauan absen bertanda (Tandai Sudah Ditinjau / Arahkan Koreksi) tetap lewat repository absen-bertanda.
 */
import type {
  AttendanceRecordFilter,
  AttendanceRecordPage,
  AttendanceRecordQuery,
  AttendanceRecordSummary,
} from "./attendance-record";

export interface AttendanceRecordRepository {
  /** Satu halaman baris sesuai filter, saringan kolom, urutan, dan halaman. */
  list(query: AttendanceRecordQuery): Promise<AttendanceRecordPage>;
  summary(filter: AttendanceRecordFilter): Promise<AttendanceRecordSummary>;
  /** Unduh Excel sesuai query tabel; hasilnya nama file yang tersimpan. */
  exportExcel(query: AttendanceRecordQuery, fallbackFileName: string): Promise<string>;
}
