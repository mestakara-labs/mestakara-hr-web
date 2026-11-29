"use client";

import Link from "next/link";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";

import {
  createDataTableColumnHelper,
  defineTableConfig,
  employeeColumns,
  type DataTableColumnDef,
  type FilterOption,
} from "@/components/shared/data-table";
import { hoursLabel, rupiahLabel, signedHoursLabel } from "@/features/approval-lembur";

import type { OvertimeRecapItem, OvertimeRecapTotals } from "../domain/overtime-recap";
import { datesLabel, PAYROLL_STATUS_OPTIONS, payrollLabel } from "../domain/overtime-recap-rules";

const col = createDataTableColumnHelper<OvertimeRecapItem>();

export interface RecapFilterOptions {
  employmentStatuses: FilterOption[];
  positions: FilterOption[];
  divisions: FilterOption[];
  subUnits: FilterOption[];
  placementObjects: FilterOption[];
  workGroups: FilterOption[];
}

function withFilter(column: DataTableColumnDef<OvertimeRecapItem>, options: FilterOption[]): DataTableColumnDef<OvertimeRecapItem> {
  // Server hanya bisa mengurutkan kolom tertentu, jadi kolom saringan tidak bisa diurutkan.
  return { ...column, enableSorting: false, meta: { ...column.meta, filter: { options } } };
}

/** Kolom NIK / No. Registrasi: kotak cari tetap ada (dikirim sebagai `search` server), tanpa urutan. */
function withoutSorting(column: DataTableColumnDef<OvertimeRecapItem>): DataTableColumnDef<OvertimeRecapItem> {
  return { ...column, enableSorting: false };
}

const dash = <span className="text-fg-tertiary">-</span>;

/**
 * KONFIGURASI TABEL REKAP LEMBUR (18 kolom, desain v2 "Rekap Lembur – Tabel Lengkap") + baris "Total periode":
 *
 *   Karyawan* | NIK | No. Registrasi | Status Karyawan | Jabatan | Bidang | Subunit | Objek Penempatan | Regu |
 *   Jumlah Lembur | Tanggal Lembur | Jam Diajukan | Jam Disetujui | Selisih Jam | Tarif Dasar/Jam | Total Biaya |
 *   Daftar Upah | Aksi                                                                      (* tetap saat digeser)
 *
 * Kolom urut: Karyawan, Jumlah Lembur, Jam Disetujui, Total Biaya (sesuai server). Baris total dari `meta.totals`.
 */
export function createRecapTableConfig(
  options: RecapFilterOptions,
  employeeHref: (employeeId: string) => string,
  totals: OvertimeRecapTotals | null,
  employeesCount: number,
) {
  const [employee, nik, registrationNumber, employmentStatus, position, division, subUnit, placementObject, workGroup] =
    employeeColumns<OvertimeRecapItem>({
      getEmployee: (item) => item.employee,
      nameHref: (item) => employeeHref(item.employee.id),
    });

  return defineTableConfig<OvertimeRecapItem>({
    getRowId: (item) => item.employee.id,
    emptyMessage: "Belum ada lembur disetujui yang cocok dengan periode atau saringan.",
    tableClassName: "min-w-[170rem]",
    stickyLabel: "Kolom Karyawan",
    defaultSorting: [{ id: "totalCost", desc: true }],
    footerRow: totals
      ? {
          employee: "Total periode",
          overtimeCount: `${totals.overtime_count} kali`,
          overtimeDates: <span className="typo-body-s font-normal text-fg-tertiary">{employeesCount} karyawan</span>,
          requestedMinutes: hoursLabel(totals.requested_minutes),
          approvedMinutes: hoursLabel(totals.approved_minutes),
          differenceMinutes: <span className="text-fg-warning">{signedHoursLabel(totals.approved_minutes - totals.requested_minutes)}</span>,
          totalCost: rupiahLabel(totals.total_cost),
        }
      : undefined,
    columns: [
      { ...employee, meta: { ...employee.meta, search: { placeholder: "Cari nama / NIK / No. Reg..." } } },
      withoutSorting(nik),
      withoutSorting(registrationNumber),
      withFilter(employmentStatus, options.employmentStatuses),
      withFilter(position, options.positions),
      withFilter(division, options.divisions),
      withFilter(subUnit, options.subUnits),
      withFilter(placementObject, options.placementObjects),
      withFilter(workGroup, options.workGroups),
      col.accessor("overtime_count", {
        id: "overtimeCount",
        header: "Jumlah Lembur",
        meta: { nowrap: true, alignRight: true },
        cell: ({ getValue }) => `${getValue()} kali`,
      }),
      col.accessor((item) => item.overtime_dates.join(","), {
        id: "overtimeDates",
        header: "Tanggal Lembur",
        enableSorting: false,
        meta: { minWidth: "min-w-36" },
        cell: ({ row }) => datesLabel(row.original.overtime_dates),
      }),
      col.accessor("requested_minutes", {
        id: "requestedMinutes",
        header: "Jam Diajukan",
        enableSorting: false,
        meta: { nowrap: true, alignRight: true },
        cell: ({ getValue }) => hoursLabel(getValue()),
      }),
      col.accessor("approved_minutes", {
        id: "approvedMinutes",
        header: "Jam Disetujui",
        meta: { nowrap: true, alignRight: true },
        cell: ({ getValue }) => <span className="text-fg-link">{hoursLabel(getValue())}</span>,
      }),
      col.accessor("difference_minutes", {
        id: "differenceMinutes",
        header: "Selisih Jam",
        enableSorting: false,
        meta: { nowrap: true, alignRight: true },
        cell: ({ getValue }) => (getValue() === 0 ? dash : <span className="text-fg-warning">{signedHoursLabel(getValue())}</span>),
      }),
      col.accessor((item) => item.hourly_rate ?? -1, {
        id: "hourlyRate",
        header: "Tarif Dasar/Jam",
        enableSorting: false,
        meta: { nowrap: true, alignRight: true },
        cell: ({ row }) => rupiahLabel(row.original.hourly_rate),
      }),
      col.accessor((item) => item.total_cost ?? -1, {
        id: "totalCost",
        header: "Total Biaya",
        meta: { nowrap: true, alignRight: true },
        cell: ({ row }) => <span className="text-fg-link">{rupiahLabel(row.original.total_cost)}</span>,
      }),
      col.accessor("payroll_status", {
        id: "payrollStatus",
        header: "Daftar Upah",
        enableSorting: false,
        meta: { filter: { options: PAYROLL_STATUS_OPTIONS.map(({ value, label }) => ({ value, label })) }, nowrap: true },
        cell: ({ row }) => {
          const payroll = payrollLabel(row.original);
          return <Badge variant={payroll.tone}>{payroll.label}</Badge>;
        },
      }),
      col.display({
        id: "actions",
        header: "Aksi",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) => (
          <Button size="sm" variant="outline" asChild>
            <Link href={employeeHref(row.original.employee.id)}>Rincian</Link>
          </Button>
        ),
      }),
    ],
  });
}
