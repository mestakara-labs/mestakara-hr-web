"use client";

import { useCallback, useMemo, useState } from "react";
import { Download, FileText } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";

import { DateRangeFilter } from "@/components/shared/DateRangeFilter";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { lockedSubUnitId } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { bidangModule } from "@/features/bidang";
import { jabatanModule } from "@/features/jabatan";
import { EMPLOYMENT_STATUS_OPTIONS } from "@/features/karyawan";
import { objekPenempatanModule } from "@/features/objek-penempatan";
import { reguKerjaModule } from "@/features/regu-kerja";
import { subUnitModule } from "@/features/sub-unit";
import { useLoad } from "@/hooks/useLoad";
import { currentMonthRange, dateRangeLabel, type DateRange } from "@/lib/date-range-rules";

import type { OvertimeRecapFilter, OvertimeRecapQuery, RecapExportFormat } from "../domain/overtime-recap";
import { rekapLemburModule } from "../rekap-lembur.factory";
import { ExportRecapDialog } from "./ExportRecapDialog";
import { RecapBreakdownCards } from "./RecapBreakdownCards";
import { RecapSummaryCards } from "./RecapSummaryCards";
import { RecapTableSection } from "./RecapTableSection";
import type { RecapFilterOptions } from "./recap-table-config";

export const REKAP_LEMBUR_URL = "/dashboard/rekap-lembur";

const uniqueSorted = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
const toOptions = (values: string[]) => values.map((value) => ({ value, label: value }));

/**
 * Halaman REKAP LEMBUR (desain v2 "Rekap Lembur – Daftar"):
 *
 *   Rekap Lembur                                                         [📄 Unduh PDF] [⤓ Ekspor Excel]
 *   [📅 Periode] [Semua subunit ▾] [Semua status ▾] [Semua bidang ▾]                       ↺ Bulan Ini
 *   [Total Jam Lembur] [Total Biaya Lembur] [Karyawan Lembur] [Dibanding <bulan lalu>]
 *   [Biaya per Subunit]                    [Biaya per Minggu]
 *   [Rekap per Karyawan — tabel 18 kolom + Total periode]
 *
 * Hanya lembur disetujui/disesuaikan. Kedua tombol di kepala membuka Dialog Ekspor dengan format sudah terpilih.
 */
export function RekapLemburPage() {
  const { user } = useAuth();
  const lockedSubUnit = lockedSubUnitId(user);
  const [range, setRange] = useState<DateRange>(() => currentMonthRange());
  const [subUnitId, setSubUnitId] = useState(lockedSubUnit ?? "");
  const [employmentStatus, setEmploymentStatus] = useState("");
  const [divisionId, setDivisionId] = useState("");
  const [exportFormat, setExportFormat] = useState<RecapExportFormat | null>(null);
  const [lastQuery, setLastQuery] = useState<{ query: OvertimeRecapQuery; total: number } | null>(null);

  const filter: OvertimeRecapFilter = { date_from: range.from, date_to: range.to, sub_unit_id: subUnitId, employment_status: employmentStatus, division_id: divisionId };
  const summary = useLoad(() => rekapLemburModule.repository.summary(filter), [range.from, range.to, subUnitId, employmentStatus, divisionId]);

  const subUnits = useLoad(() => subUnitModule.repository.list(), []);
  const workGroups = useLoad(() => reguKerjaModule.repository.list(), []);
  const positions = useLoad(() => jabatanModule.repository.list(), []);
  const divisions = useLoad(() => bidangModule.repository.list(), []);
  const placementObjects = useLoad(() => objekPenempatanModule.repository.list(), []);

  const filterOptions = useMemo<RecapFilterOptions>(
    () => ({
      employmentStatuses: toOptions(EMPLOYMENT_STATUS_OPTIONS),
      positions: toOptions(uniqueSorted((positions.data ?? []).map((item) => item.title))),
      divisions: toOptions(uniqueSorted((divisions.data ?? []).map((item) => item.name))),
      subUnits: (subUnits.data ?? []).map((item) => ({ value: item.id, label: item.name })),
      placementObjects: toOptions(uniqueSorted((placementObjects.data ?? []).map((item) => item.name))),
      workGroups: toOptions(uniqueSorted((workGroups.data ?? []).map((item) => item.name))),
    }),
    [positions.data, divisions.data, subUnits.data, placementObjects.data, workGroups.data],
  );

  const employeeHref = useCallback(
    (employeeId: string) => `${REKAP_LEMBUR_URL}/${employeeId}?date_from=${range.from}&date_to=${range.to}`,
    [range.from, range.to],
  );
  const rememberQuery = useCallback((query: OvertimeRecapQuery, total: number) => setLastQuery({ query, total }), []);

  const subUnitName = (subUnits.data ?? []).find((item) => item.id === subUnitId)?.name ?? "semua subunit";
  const exportDescription = `Periode ${dateRangeLabel(range)} · ${subUnitName}${lastQuery ? ` · ${lastQuery.total} karyawan` : ""}`;

  return (
    <div className="flex w-full flex-col gap-5">
      <PageHeader
        title="Rekap Lembur"
        description="Daftar lembur yang sudah disetujui per periode, dirangkum per karyawan. Angka ini menjadi komponen lembur di Daftar Upah."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setExportFormat("pdf")}>
              <FileText />
              Unduh PDF
            </Button>
            <Button onClick={() => setExportFormat("xlsx")}>
              <Download />
              Ekspor Excel
            </Button>
          </div>
        }
      />

      <DateRangeFilter
        value={range}
        onChange={setRange}
        loading={summary.refreshing}
        note="Sama dengan lembur yang dibayar di Daftar Upah: lembur yang Disetujui atau Disesuaikan di Approval Lembur, ditambah lembur dari Unggah Lembur (Excel), input manual, dan rekomendasi DW. Pengajuan yang masih menunggu atau ditolak tidak masuk rekap."
      >
        <NativeSelect aria-label="Subunit" value={subUnitId} disabled={lockedSubUnit !== null} onChange={(event) => setSubUnitId(event.target.value)} className="w-40">
          <NativeSelectOption value="">Semua subunit</NativeSelectOption>
          {(subUnits.data ?? []).map((item) => (
            <NativeSelectOption key={item.id} value={item.id}>
              {item.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Status karyawan" value={employmentStatus} onChange={(event) => setEmploymentStatus(event.target.value)} className="w-36">
          <NativeSelectOption value="">Semua status</NativeSelectOption>
          {EMPLOYMENT_STATUS_OPTIONS.map((status) => (
            <NativeSelectOption key={status} value={status}>
              {status.replace(/^Karyawan\s+/i, "")}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Bidang" value={divisionId} onChange={(event) => setDivisionId(event.target.value)} className="w-40">
          <NativeSelectOption value="">Semua bidang</NativeSelectOption>
          {(divisions.data ?? []).map((item) => (
            <NativeSelectOption key={item.id} value={item.id}>
              {item.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </DateRangeFilter>

      {summary.loading && <PageLoading label="Memuat ringkasan lembur..." />}
      {summary.error && <PageError message={summary.error} />}
      {summary.data && (
        <>
          <RecapSummaryCards summary={summary.data} periodMonth={range.to.slice(0, 7)} />
          <RecapBreakdownCards summary={summary.data} />
        </>
      )}

      <RecapTableSection filter={filter} filterOptions={filterOptions} employeeHref={employeeHref} onQueryChange={rememberQuery} />

      <ExportRecapDialog initialFormat={exportFormat} query={lastQuery?.query ?? null} description={exportDescription} onClose={() => setExportFormat(null)} />
    </div>
  );
}
