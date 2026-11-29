"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";
import { toast } from "@mestakara/ui/sonner";

import { DateRangeFilter } from "@/components/shared/DateRangeFilter";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { ABILITY, lockedSubUnitId } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { bidangModule } from "@/features/bidang";
import { jabatanModule } from "@/features/jabatan";
import { EMPLOYMENT_STATUS_OPTIONS } from "@/features/karyawan";
import { objekPenempatanModule } from "@/features/objek-penempatan";
import { reguKerjaModule } from "@/features/regu-kerja";
import { subUnitModule } from "@/features/sub-unit";
import { useLoad } from "@/hooks/useLoad";
import { currentMonthRange, type DateRange } from "@/lib/date-range-rules";
import { ApiError } from "@/lib/http-client";

import type { OvertimeFilter, OvertimeQuery, OvertimeStatus } from "../domain/overtime-request";
import { approvalLemburModule } from "../approval-lembur.factory";
import { CostBreakdownCards } from "./CostBreakdownCards";
import { OvertimeFlowCard } from "./OvertimeFlowCard";
import { OvertimeTableSection } from "./OvertimeTableSection";
import type { OvertimeFilterOptions } from "./overtime-table-config";

export const APPROVAL_LEMBUR_URL = "/dashboard/approval-lembur";
const detailHref = (id: string) => `${APPROVAL_LEMBUR_URL}/${id}`;

const uniqueSorted = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
const toOptions = (values: string[]) => values.map((value) => ({ value, label: value }));

/**
 * Halaman APPROVAL LEMBUR (desain v2 "Approval Lembur – Daftar"):
 *
 *   Approval Lembur                                                                       [⤓ Ekspor]
 *   [📅 Periode] [Semua subunit ▾] [Semua regu ▾]                                          ↺ Bulan Ini
 *   [Lembur dan Biaya: Menunggu Atasan › Menunggu Verifikasi › Disetujui | Ditolak]
 *   Rincian Biaya Lembur Disetujui: [Per Subunit] [Per Status Karyawan] [Per Bidang] [Per Objek Penempatan]
 *   [Tabel 26 kolom, terbaru dulu]                      [N lembur dipilih · jam · biaya  Tolak | Setujui N Terpilih]
 *
 * Tidak ada anggaran lembur. Admin Sub Unit: subunit dikunci.
 */
export function ApprovalLemburPage() {
  const { user, can } = useAuth();
  const lockedSubUnit = lockedSubUnitId(user);
  const [range, setRange] = useState<DateRange>(() => currentMonthRange());
  const [subUnitId, setSubUnitId] = useState(lockedSubUnit ?? "");
  const [workGroupId, setWorkGroupId] = useState("");
  const [flowStatus, setFlowStatus] = useState<OvertimeStatus | null>(null);
  const [exporting, setExporting] = useState(false);
  const lastQuery = useRef<OvertimeQuery | null>(null);

  const filter: OvertimeFilter = { date_from: range.from, date_to: range.to, sub_unit_id: subUnitId, work_group_id: workGroupId };
  const summary = useLoad(() => approvalLemburModule.repository.summary(filter), [range.from, range.to, subUnitId, workGroupId]);

  const subUnits = useLoad(() => subUnitModule.repository.list(), []);
  const workGroups = useLoad(() => reguKerjaModule.repository.list(), []);
  const positions = useLoad(() => jabatanModule.repository.list(), []);
  const divisions = useLoad(() => bidangModule.repository.list(), []);
  const placementObjects = useLoad(() => objekPenempatanModule.repository.list(), []);

  const filterOptions = useMemo<OvertimeFilterOptions>(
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
  const groupsInSubUnit = (workGroups.data ?? []).filter((group) => !subUnitId || group.sub_unit.id === subUnitId);

  const rememberQuery = useCallback((query: OvertimeQuery) => {
    lastQuery.current = query;
  }, []);

  async function exportExcel() {
    if (!lastQuery.current) return;
    setExporting(true);
    try {
      const fileName = await approvalLemburModule.repository.exportExcel(lastQuery.current, `Approval Lembur ${range.from} sd ${range.to}.xlsx`);
      toast.success("Ekspor berhasil", { description: fileName });
    } catch (error) {
      toast.error("Ekspor gagal", { description: error instanceof ApiError ? error.message : "Terjadi kesalahan. Silakan coba lagi." });
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-5">
      <PageHeader
        title="Approval Lembur"
        description="Pengajuan lembur dari aplikasi mobile. Lembur langsung menambah biaya upah, jadi admin dapat menyesuaikan jam yang disetujui sebelum masuk Daftar Upah."
        action={
          <Button variant="outline" onClick={exportExcel} disabled={exporting}>
            <Download />
            {exporting ? "Mengekspor..." : "Ekspor"}
          </Button>
        }
      />

      <DateRangeFilter
        value={range}
        onChange={setRange}
        loading={summary.refreshing}
        note="Periode dihitung dari tanggal lembur. Biaya memakai tarif dasar per jam dan pengali di Pengaturan Lembur."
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

      {summary.loading && <PageLoading label="Memuat ringkasan lembur..." />}
      {summary.error && <PageError message={summary.error} />}
      {summary.data && (
        <>
          <OvertimeFlowCard summary={summary.data} active={flowStatus} onSelect={setFlowStatus} />
          <CostBreakdownCards summary={summary.data} />
        </>
      )}

      <OvertimeTableSection
        filter={filter}
        flowStatus={flowStatus}
        filterOptions={filterOptions}
        detailHref={detailHref}
        canAdjust={can(ABILITY.overtimeAdjust)}
        approvedCost={summary.data?.by_status.approved.estimated_cost ?? null}
        onQueryChange={rememberQuery}
        onChanged={summary.reload}
      />
    </div>
  );
}
