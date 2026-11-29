/**
 * KONTRAK DATA REKAP LEMBUR (lembur.rekap).
 *
 *   Presentation ──► OvertimeRecapRepository (di sini) ◄── overtime-recap-api-repository
 */
import type {
  OvertimeRecapEmployee,
  OvertimeRecapFilter,
  OvertimeRecapPage,
  OvertimeRecapQuery,
  OvertimeRecapSummary,
  RecapExportFormat,
  RecapExportOptions,
} from "./overtime-recap";

export interface OvertimeRecapRepository {
  list(query: OvertimeRecapQuery): Promise<OvertimeRecapPage>;
  summary(filter: OvertimeRecapFilter): Promise<OvertimeRecapSummary>;
  employee(employeeId: string, dateFrom: string, dateTo: string): Promise<OvertimeRecapEmployee>;
  /** Unduh rekap (Excel/PDF, per karyawan/per tanggal); hasilnya nama file yang tersimpan. */
  exportRecap(query: OvertimeRecapQuery, options: RecapExportOptions, fallbackFileName: string): Promise<string>;
  /** Unduh rincian lembur satu karyawan. */
  exportEmployee(employeeId: string, dateFrom: string, dateTo: string, format: RecapExportFormat, fallbackFileName: string): Promise<string>;
}
