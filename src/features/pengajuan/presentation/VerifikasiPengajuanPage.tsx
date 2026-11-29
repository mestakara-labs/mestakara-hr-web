"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";
import { toast } from "@mestakara/ui/sonner";

import { DateRangeFilter } from "@/components/shared/DateRangeFilter";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError } from "@/components/shared/PageState";
import { lockedSubUnitId } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { jabatanModule } from "@/features/jabatan";
import { objekPenempatanModule } from "@/features/objek-penempatan";
import { reguKerjaModule } from "@/features/regu-kerja";
import { subUnitModule } from "@/features/sub-unit";
import { useLoad } from "@/hooks/useLoad";
import { currentMonthRange, dateRangeLabel, type DateRange } from "@/lib/date-range-rules";
import { ApiError } from "@/lib/http-client";

import type { RequestStatus, SelfServiceRequestFilter, SelfServiceRequestQuery } from "../domain/self-service-request";
import { pengajuanModule } from "../pengajuan.factory";
import { ApprovalFlowCard } from "./ApprovalFlowCard";
import type { RequestFilterOptions } from "./request-table-config";
import { RequestsTableSection } from "./RequestsTableSection";

export const PENGAJUAN_URL = "/dashboard/approval-izin-cuti";
const detailHref = (id: string) => `${PENGAJUAN_URL}/${id}`;

/** Urutkan & buang nama kembar untuk pilihan saringan. */
const uniqueSorted = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));

/**
 * Halaman APPROVAL IZIN/CUTI (desain v2 "Approval Izin/Cuti – Daftar (Semua)"):
 *
 *   Approval Izin/Cuti                                                                   [⤓ Ekspor]
 *   [📅 Periode 1 Nov – 22 Nov] [Semua subunit ▾] [Semua regu ▾]                          ↺ Bulan Ini
 *   [Alur Approval: Diajukan › Menunggu Atasan › Menunggu Verifikasi › Disetujui | Ditolak]
 *   [Tabel 18 kolom, terbaru dulu]                                        [Verifikasi N Terpilih]
 *
 * Hanya izin, cuti, dan dinas luar; lembur diproses di Approval Lembur. Admin Sub Unit: subunit dikunci.
 */
export function VerifikasiPengajuanPage() {
  const { user } = useAuth();
  const lockedSubUnit = lockedSubUnitId(user);
  const [range, setRange] = useState<DateRange>(() => currentMonthRange());
  const [subUnitId, setSubUnitId] = useState(lockedSubUnit ?? "");
  const [workGroupId, setWorkGroupId] = useState("");
  const [flowStatus, setFlowStatus] = useState<RequestStatus | null>(null);
  const [exporting, setExporting] = useState(false);
  const lastQuery = useRef<SelfServiceRequestQuery | null>(null);

  const filter: SelfServiceRequestFilter = { date_from: range.from, date_to: range.to, sub_unit_id: subUnitId, work_group_id: workGroupId };
  const summary = useLoad(() => pengajuanModule.repository.summary(filter), [range.from, range.to, subUnitId, workGroupId]);

  const subUnits = useLoad(() => subUnitModule.repository.list(), []);
  const workGroups = useLoad(() => reguKerjaModule.repository.list(), []);
  const positions = useLoad(() => jabatanModule.repository.list(), []);
  const placementObjects = useLoad(() => objekPenempatanModule.repository.list(), []);

  const filterOptions = useMemo<RequestFilterOptions>(
    () => ({
      positions: uniqueSorted((positions.data ?? []).map((item) => item.title)).map((title) => ({ value: title, label: title })),
      subUnits: (subUnits.data ?? []).map((item) => ({ value: item.id, label: item.name })),
      placementObjects: uniqueSorted((placementObjects.data ?? []).map((item) => item.name)).map((name) => ({ value: name, label: name })),
      workGroups: uniqueSorted((workGroups.data ?? []).map((item) => item.name)).map((name) => ({ value: name, label: name })),
    }),
    [positions.data, subUnits.data, placementObjects.data, workGroups.data],
  );
  const groupsInSubUnit = (workGroups.data ?? []).filter((group) => !subUnitId || group.sub_unit.id === subUnitId);

  const rememberQuery = useCallback((query: SelfServiceRequestQuery) => {
    lastQuery.current = query;
  }, []);
  const reloadSummary = summary.reload;

  async function exportExcel() {
    if (!lastQuery.current) return;
    setExporting(true);
    try {
      const fileName = await pengajuanModule.repository.exportExcel(lastQuery.current, `Approval Izin Cuti ${range.from} sd ${range.to}.xlsx`);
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
        title="Approval Izin/Cuti"
        description="Pengajuan izin, cuti, dan dinas luar dari aplikasi mobile. Urutan: disetujui atasan → diverifikasi admin → mengisi kehadiran. Lembur diproses di menu Approval Lembur."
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
        note="Periode dihitung dari tanggal pengajuan (beririsan dengan rentang). Periode, subunit, dan regu berlaku untuk ringkasan dan tabel di bawah."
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

      {summary.error && <PageError message={summary.error} />}
      {summary.data && <ApprovalFlowCard summary={summary.data} periodLabel={dateRangeLabel(range)} active={flowStatus} onSelect={setFlowStatus} />}

      <RequestsTableSection
        filter={filter}
        flowStatus={flowStatus}
        filterOptions={filterOptions}
        detailHref={detailHref}
        onQueryChange={rememberQuery}
        onChanged={reloadSummary}
      />
    </div>
  );
}
