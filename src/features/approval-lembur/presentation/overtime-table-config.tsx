"use client";

import Link from "next/link";
import { Check, Clock } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";

import {
  createDataTableColumnHelper,
  defineTableConfig,
  employeeColumns,
  selectColumn,
  type DataTableColumnDef,
  type FilterOption,
} from "@/components/shared/data-table";

import type { OvertimeRequest, OvertimeTimeRange } from "../domain/overtime-request";
import {
  canDecide,
  displayClock,
  hoursLabel,
  OVERTIME_STATUS_OPTIONS,
  overtimeStatusBadge,
  rupiahLabel,
  signedRupiahLabel,
  SUPERVISOR_DECISION_OPTIONS,
} from "../domain/overtime-request-rules";

const col = createDataTableColumnHelper<OvertimeRequest>();

/** Pilihan saringan dari data master (mode server: daftar tetap, tidak dari isi halaman). */
export interface OvertimeFilterOptions {
  employmentStatuses: FilterOption[];
  positions: FilterOption[];
  divisions: FilterOption[];
  subUnits: FilterOption[];
  placementObjects: FilterOption[];
  workGroups: FilterOption[];
}

interface OvertimeTableHandlers {
  detailHref: (id: string) => string;
  /** Tombol Sesuaikan (null = pengguna tidak boleh menyesuaikan) */
  onAdjust: ((request: OvertimeRequest) => void) | null;
  /** Tombol Setujui satu baris */
  onApprove: (request: OvertimeRequest) => void;
}

function withFilter(column: DataTableColumnDef<OvertimeRequest>, options: FilterOption[]): DataTableColumnDef<OvertimeRequest> {
  // Server hanya bisa mengurutkan kolom tertentu, jadi kolom saringan tidak bisa diurutkan.
  return { ...column, enableSorting: false, meta: { ...column.meta, filter: { options } } };
}

/** Kolom NIK / No. Registrasi: kotak cari tetap ada (dikirim sebagai `search` server), tanpa urutan. */
function withoutSorting(column: DataTableColumnDef<OvertimeRequest>): DataTableColumnDef<OvertimeRequest> {
  return { ...column, enableSorting: false };
}

const dash = <span className="text-fg-tertiary">-</span>;

function shortDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

function shortDateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Tiga kolom satu rentang jam: Mulai, Selesai, Durasi. */
function rangeColumns(suffix: "Requested" | "Approved", label: string, pick: (request: OvertimeRequest) => OvertimeTimeRange | null) {
  return [
    col.accessor((request) => pick(request)?.start ?? "", {
      id: `start${suffix}`,
      header: `Mulai ${label}`,
      enableSorting: false,
      meta: { nowrap: true },
      cell: ({ row }) => (pick(row.original) ? <span className="tabular-nums">{displayClock(pick(row.original)!.start)}</span> : dash),
    }),
    col.accessor((request) => pick(request)?.end ?? "", {
      id: `end${suffix}`,
      header: `Selesai ${label}`,
      enableSorting: false,
      meta: { nowrap: true },
      cell: ({ row }) => (pick(row.original) ? <span className="tabular-nums">{displayClock(pick(row.original)!.end)}</span> : dash),
    }),
    col.accessor((request) => pick(request)?.duration_minutes ?? -1, {
      id: `duration${suffix}`,
      header: `Durasi ${label}`,
      enableSorting: false,
      meta: { nowrap: true, alignRight: true },
      cell: ({ row }) => {
        const range = pick(row.original);
        if (!range) return dash;
        const changed = suffix === "Approved" && row.original.is_adjusted && range.duration_minutes !== row.original.requested.duration_minutes;
        return changed ? (
          <div className="text-right">
            <p className="text-fg-warning">{hoursLabel(range.duration_minutes)}</p>
            <p className="typo-body-s text-fg-tertiary">dari {hoursLabel(row.original.requested.duration_minutes)}</p>
          </div>
        ) : (
          hoursLabel(range.duration_minutes)
        );
      },
    }),
  ];
}

/**
 * KONFIGURASI TABEL APPROVAL LEMBUR (26 kolom, desain v2 "Approval Lembur – Tabel Lengkap"):
 *
 *   ☐* Karyawan* | NIK | No. Registrasi | Status Karyawan | Jabatan | Bidang | Subunit | Objek Penempatan | Regu | Tanggal |
 *   Mulai/Selesai/Durasi Diajukan | Mulai/Selesai/Durasi Disetujui | Absen Pulang | Tarif Dasar/Jam | Biaya Diajukan |
 *   Biaya Disetujui | Selisih | Alasan Lembur | Atasan | Keputusan Atasan | Status | Aksi        (* tetap saat digeser)
 *
 * Baris Menunggu Verifikasi: [Sesuaikan] [Setujui]; lainnya [Lihat]. Bawaan urutan: terbaru dulu (server).
 */
export function createOvertimeTableConfig(options: OvertimeFilterOptions, handlers: OvertimeTableHandlers) {
  const select = selectColumn<OvertimeRequest>((request) => `${request.employee.name} ${request.date}`);
  const [employee, nik, registrationNumber, employmentStatus, position, division, subUnit, placementObject, workGroup] =
    employeeColumns<OvertimeRequest>({
      getEmployee: (request) => request.employee,
      nameHref: (request) => handlers.detailHref(request.id),
      sticky: { left: "left-10", edge: true },
    });

  return defineTableConfig<OvertimeRequest>({
    getRowId: (request) => request.id,
    emptyMessage: "Tidak ada lembur yang cocok dengan periode atau saringan.",
    tableClassName: "min-w-[230rem]",
    stickyLabel: "Kolom centang dan Karyawan",
    columns: [
      { ...select, meta: { ...select.meta, width: "w-10 min-w-10 max-w-10", sticky: { left: "left-0" } } },
      { ...employee, meta: { ...employee.meta, search: { placeholder: "Cari nama / NIK / No. Reg / No. lembur..." } } },
      withoutSorting(nik),
      withoutSorting(registrationNumber),
      withFilter(employmentStatus, options.employmentStatuses),
      withFilter(position, options.positions),
      withFilter(division, options.divisions),
      withFilter(subUnit, options.subUnits),
      withFilter(placementObject, options.placementObjects),
      withFilter(workGroup, options.workGroups),
      col.accessor("date", { header: "Tanggal", meta: { nowrap: true }, cell: ({ getValue }) => shortDate(getValue()) }),
      ...rangeColumns("Requested", "Diajukan", (request) => request.requested),
      ...rangeColumns("Approved", "Disetujui", (request) => request.approved),
      col.accessor((request) => request.clock_out_at ?? "", {
        id: "clockOut",
        header: "Absen Pulang",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) => (row.original.clock_out_at ? <span className="tabular-nums">{displayClock(row.original.clock_out_at)}</span> : dash),
      }),
      col.accessor((request) => request.hourly_rate ?? -1, {
        id: "hourlyRate",
        header: "Tarif Dasar/Jam",
        enableSorting: false,
        meta: { nowrap: true, alignRight: true },
        cell: ({ row }) => rupiahLabel(row.original.hourly_rate),
      }),
      col.accessor((request) => request.requested_cost ?? -1, {
        id: "requestedCost",
        header: "Biaya Diajukan",
        enableSorting: false,
        meta: { nowrap: true, alignRight: true },
        cell: ({ row }) => rupiahLabel(row.original.requested_cost),
      }),
      col.accessor((request) => request.approved_cost ?? -1, {
        id: "approvedCost",
        header: "Biaya Disetujui",
        meta: { nowrap: true, alignRight: true },
        cell: ({ row }) => (row.original.approved_cost == null ? dash : <span className="text-fg-link">{rupiahLabel(row.original.approved_cost)}</span>),
      }),
      col.accessor((request) => request.cost_difference ?? 0, {
        id: "costDifference",
        header: "Selisih",
        enableSorting: false,
        meta: { nowrap: true, alignRight: true },
        cell: ({ row }) => {
          const value = row.original.cost_difference;
          if (value == null || value === 0) return dash;
          return <span className={value < 0 ? "text-fg-success" : "text-fg-danger"}>{signedRupiahLabel(value)}</span>;
        },
      }),
      col.accessor((request) => request.reason ?? "", {
        id: "reason",
        header: "Alasan Lembur",
        enableSorting: false,
        meta: { minWidth: "min-w-56" },
        cell: ({ getValue }) => getValue() || dash,
      }),
      col.accessor((request) => request.supervisor?.name ?? "", {
        id: "supervisor",
        header: "Atasan",
        enableSorting: false,
        meta: { minWidth: "min-w-40" },
        cell: ({ getValue }) => getValue() || dash,
      }),
      col.accessor((request) => request.supervisor?.decision ?? "pending", {
        id: "supervisorDecision",
        header: "Keputusan Atasan",
        enableSorting: false,
        meta: { filter: { options: SUPERVISOR_DECISION_OPTIONS }, minWidth: "min-w-44" },
        cell: ({ row }) => <SupervisorDecision request={row.original} />,
      }),
      col.accessor("status", {
        header: "Status",
        enableSorting: false,
        meta: { filter: { options: OVERTIME_STATUS_OPTIONS.map(({ value, label }) => ({ value, label })) }, nowrap: true },
        cell: ({ row }) => {
          const badge = overtimeStatusBadge(row.original);
          return <Badge variant={badge.tone}>{badge.label}</Badge>;
        },
      }),
      col.display({
        id: "actions",
        header: "Aksi",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) =>
          canDecide(row.original.status) ? (
            <div className="flex gap-2">
              {handlers.onAdjust && (
                <Button size="sm" variant="outline" onClick={() => handlers.onAdjust?.(row.original)}>
                  <Clock />
                  Sesuaikan
                </Button>
              )}
              <Button size="sm" onClick={() => handlers.onApprove(row.original)}>
                <Check />
                Setujui
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" asChild>
              <Link href={handlers.detailHref(row.original.id)}>Lihat</Link>
            </Button>
          ),
      }),
    ],
  });
}

/** "Disetujui / 9 Nov 2026 16.20", "Belum memutuskan / menunggu sejak 10 Nov", "Ditolak / ..." */
function SupervisorDecision({ request }: { request: OvertimeRequest }) {
  const decision = request.supervisor?.decision ?? null;
  const decidedAt = request.supervisor?.decided_at;
  if (decision === "approved" || decision === "rejected") {
    return (
      <div>
        <p className={decision === "approved" ? "text-fg-success" : "text-fg-danger"}>{decision === "approved" ? "Disetujui" : "Ditolak"}</p>
        {decidedAt && <p className="typo-body-s text-fg-tertiary">{shortDateTime(decidedAt)}</p>}
      </div>
    );
  }
  if (request.status === "rejected") {
    return <p className="text-fg-danger">Ditolak</p>;
  }
  return (
    <div>
      <p className="text-fg-warning">Belum memutuskan</p>
      {request.submitted_at && (
        <p className="typo-body-s text-fg-tertiary">
          menunggu sejak {new Date(request.submitted_at).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
        </p>
      )}
    </div>
  );
}
