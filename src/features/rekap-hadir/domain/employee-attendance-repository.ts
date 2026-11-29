/**
 * KONTRAK DATA RIWAYAT ABSENSI SATU KARYAWAN.
 *
 *   Presentation ──► EmployeeAttendanceRepository (di sini) ◄── employee-attendance-api-repository
 *
 * Gagal -> melempar ApiError. `day()` mengembalikan null bila tidak ada absen pada tanggal itu (404).
 */
import type { AttendanceCalendar, AttendanceDayDetail, EmployeeRecords } from "./employee-attendance";

export interface EmployeeAttendanceRepository {
  /** Kalender bulan "YYYY-MM". */
  calendar(employeeId: string, month: string): Promise<AttendanceCalendar>;
  /** Daftar per tanggal (terbaru dulu) + ringkasan, rentang maks. 92 hari. */
  records(employeeId: string, dateFrom: string, dateTo: string): Promise<EmployeeRecords>;
  /** Detail satu tanggal; null = tidak ada absen. */
  day(employeeId: string, date: string): Promise<AttendanceDayDetail | null>;
  /** Unduh Excel Daftar Kehadiran rentang itu; hasilnya nama file yang tersimpan. */
  exportExcel(employeeId: string, dateFrom: string, dateTo: string, fallbackFileName: string): Promise<string>;
}
