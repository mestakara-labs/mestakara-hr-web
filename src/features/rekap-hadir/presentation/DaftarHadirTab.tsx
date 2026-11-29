"use client";

import { useCallback, useMemo, useState } from "react";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";

import { DateRangeFilter } from "@/components/shared/DateRangeFilter";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { ABILITY, lockedSubUnitId } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { jabatanModule } from "@/features/jabatan";
import { objekPenempatanModule } from "@/features/objek-penempatan";
import { reguKerjaModule } from "@/features/regu-kerja";
import { subUnitModule } from "@/features/sub-unit";
import { useLoad } from "@/hooks/useLoad";
import { formatDateTime } from "@/lib/date";
import { currentMonthRange, type DateRange } from "@/lib/date-range-rules";

import type { AttendanceRecordFilter } from "../domain/attendance-record";
import { rekapHadirModule } from "../rekap-hadir.factory";
import { RankingCards } from "./RankingCards";
import { RecordSummaryCards } from "./RecordSummaryCards";
import { RecordsTableSection } from "./RecordsTableSection";
import { SubUnitAttendanceCard } from "./SubUnitAttendanceCard";
import type { RecordFilterOptions } from "./record-table-config";

/** Alamat Detail Absensi Karyawan (Tahap E4); `range` = periode awal Daftar Kehadiran di halaman itu. */
export const employeeAttendanceHref = (employeeId: string, range?: DateRange) =>
  `/dashboard/rekap-daftar-hadir/${employeeId}${range ? `?date_from=${range.from}&date_to=${range.to}` : ""}`;

/** Urutkan & buang nama kembar untuk pilihan saringan. */
const uniqueSorted = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));

/**
 * TAB "DAFTAR HADIR" di Rekap Daftar Hadir (desain v2):
 *
 *   [📅 Periode 1 Nov – 22 Nov] [Semua subunit ▾] [Semua regu ▾]                      ↺ Bulan Ini
 *   [Kehadiran] [Ketepatan Waktu] [Tidak Hadir] [Perlu Ditinjau]
 *   [Kehadiran per Subunit]
 *   [Paling Rajin] [Perlu Perhatian] [Paling Sering Terlambat]
 *   Rincian Absen per Karyawan (ServerDataTable 23 kolom)
 *
 * Periode, subunit, dan regu berlaku untuk SEMUA bagian di bawahnya. Admin Sub Unit: subunit dikunci ke subunitnya.
 */
export function DaftarHadirTab({ onReviewChanged }: { onReviewChanged?: () => void }) {
  const { user, can } = useAuth();
  const lockedSubUnit = lockedSubUnitId(user);
  const [range, setRange] = useState<DateRange>(() => currentMonthRange());
  const [subUnitId, setSubUnitId] = useState(lockedSubUnit ?? "");
  const [workGroupId, setWorkGroupId] = useState("");

  const filter: AttendanceRecordFilter = { date_from: range.from, date_to: range.to, sub_unit_id: subUnitId, work_group_id: workGroupId };
  const summary = useLoad(() => rekapHadirModule.repository.summary(filter), [range.from, range.to, subUnitId, workGroupId]);

  const subUnits = useLoad(() => subUnitModule.repository.list(), []);
  const workGroups = useLoad(() => reguKerjaModule.repository.list(), []);
  const positions = useLoad(() => jabatanModule.repository.list(), []);
  const placementObjects = useLoad(() => objekPenempatanModule.repository.list(), []);

  const filterOptions = useMemo<RecordFilterOptions>(
    () => ({
      positions: uniqueSorted((positions.data ?? []).map((item) => item.title)).map((title) => ({ value: title, label: title })),
      subUnits: (subUnits.data ?? []).map((item) => ({ value: item.id, label: item.name })),
      placementObjects: uniqueSorted((placementObjects.data ?? []).map((item) => item.name)).map((name) => ({ value: name, label: name })),
      workGroups: uniqueSorted((workGroups.data ?? []).map((item) => item.name)).map((name) => ({ value: name, label: name })),
    }),
    [positions.data, subUnits.data, placementObjects.data, workGroups.data],
  );

  const employeeHref = useCallback((employeeId: string) => employeeAttendanceHref(employeeId, range), [range]);

  const groupsInSubUnit = (workGroups.data ?? []).filter((group) => !subUnitId || group.sub_unit.id === subUnitId);
  const reloadSummary = summary.reload;
  const handleChanged = useCallback(() => {
    reloadSummary();
    onReviewChanged?.();
  }, [reloadSummary, onReviewChanged]);

  return (
    <div className="flex flex-col gap-5">
      <DateRangeFilter
        value={range}
        onChange={setRange}
        loading={summary.refreshing}
        note={`Periode, subunit, dan regu berlaku untuk ringkasan, data per subunit, peringkat, dan tabel rincian absen di bawah. Data per ${formatDateTime(new Date().toISOString())}.`}
      >
        <NativeSelect
          aria-label="Subunit"
          value={subUnitId}
          disabled={lockedSubUnit !== null}
          onChange={(event) => {
            setSubUnitId(event.target.value);
            setWorkGroupId("");
          }}
          className="w-52"
        >
          <NativeSelectOption value="">Semua subunit</NativeSelectOption>
          {(subUnits.data ?? []).map((item) => (
            <NativeSelectOption key={item.id} value={item.id}>
              {item.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Regu" value={workGroupId} onChange={(event) => setWorkGroupId(event.target.value)} className="w-48">
          <NativeSelectOption value="">Semua regu</NativeSelectOption>
          {groupsInSubUnit.map((group) => (
            <NativeSelectOption key={group.id} value={group.id}>
              {group.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </DateRangeFilter>

      {summary.loading && <PageLoading label="Memuat ringkasan kehadiran..." />}
      {summary.error && <PageError message={summary.error} />}
      {summary.data && (
        <>
          <RecordSummaryCards summary={summary.data} />
          <SubUnitAttendanceCard summary={summary.data} />
          <RankingCards summary={summary.data} employeeHref={employeeHref} />
        </>
      )}

      <RecordsTableSection
        filter={filter}
        filterOptions={filterOptions}
        employeeHref={employeeHref}
        canReview={can(ABILITY.flaggedAttendanceReview)}
        canManageManual={can(ABILITY.manualAttendanceManage)}
        onChanged={handleChanged}
      />
    </div>
  );
}
