"use client";

import Link from "next/link";
import { Paperclip } from "lucide-react";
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

import type { SelfServiceRequest } from "../domain/self-service-request";
import {
  canVerify,
  durationLabel,
  REQUEST_STATUS_OPTIONS,
  REQUEST_TYPE_OPTIONS,
  requestStatusOption,
  SUPERVISOR_DECISION_OPTIONS,
  WEB_REQUEST_TYPES,
} from "../domain/self-service-request-rules";
import { RequestTypeBadge } from "./RequestTypeBadge";

const col = createDataTableColumnHelper<SelfServiceRequest>();

/** Pilihan saringan dari data master (mode server: daftar tetap, tidak dari isi halaman). */
export interface RequestFilterOptions {
  positions: FilterOption[];
  subUnits: FilterOption[];
  placementObjects: FilterOption[];
  workGroups: FilterOption[];
}

function withFilter(column: DataTableColumnDef<SelfServiceRequest>, options: FilterOption[]): DataTableColumnDef<SelfServiceRequest> {
  // Server hanya bisa mengurutkan kolom tertentu, jadi kolom saringan tidak bisa diurutkan.
  return { ...column, enableSorting: false, meta: { ...column.meta, filter: { options } } };
}

/** Kolom NIK / No. Registrasi: kotak cari tetap ada (dikirim sebagai `search` server), tanpa urutan. */
function withoutSorting(column: DataTableColumnDef<SelfServiceRequest>): DataTableColumnDef<SelfServiceRequest> {
  return { ...column, enableSorting: false };
}

/** "Rab, 4 Nov 2026" + " 07.30" bila pengajuan berjam. */
function dateText(date: string, time: string | undefined): string {
  const day = new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  return time ? `${day} ${time.replace(":", ".")}` : day;
}

const dash = <span className="text-fg-tertiary">-</span>;

/** "3 Nov 2026, 18.10" (lebih ringkas dari formatDateTime untuk sel tabel). */
function shortDateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/**
 * KONFIGURASI TABEL APPROVAL IZIN/CUTI (18 kolom, desain v2 "Approval Izin/Cuti – Tabel Lengkap"):
 *
 *   ☐* Karyawan* | NIK | No. Registrasi | Jabatan | Subunit | Objek Penempatan | Regu | Jenis | Rincian | Tanggal Mulai |
 *   Tanggal Selesai | Durasi | Diajukan | Atasan | Keputusan Atasan | Lampiran | Status | Aksi      (* tetap saat digeser)
 *
 * Bawaan: diurutkan dari permohonan terbaru (Diajukan turun). Id kolom dipetakan ke parameter API di request-query.ts.
 */
export function createRequestTableConfig(options: RequestFilterOptions, detailHref: (id: string) => string) {
  const select = selectColumn<SelfServiceRequest>((request) => `${request.employee.name} ${request.number}`);
  const [employee, nik, registrationNumber, position, subUnit, placementObject, workGroup] = employeeColumns<SelfServiceRequest>({
    getEmployee: (request) => request.employee,
    nameHref: (request) => detailHref(request.id),
    sticky: { left: "left-10", edge: true },
    only: ["employee", "nik", "registrationNumber", "position", "subUnit", "placementObject", "workGroup"],
  });

  return defineTableConfig<SelfServiceRequest>({
    getRowId: (request) => request.id,
    emptyMessage: "Tidak ada pengajuan yang cocok dengan periode atau saringan.",
    tableClassName: "min-w-[160rem]",
    stickyLabel: "Kolom centang dan Karyawan",
    defaultSorting: [{ id: "submittedAt", desc: true }],
    columns: [
      { ...select, meta: { ...select.meta, width: "w-10 min-w-10 max-w-10", sticky: { left: "left-0" } } },
      { ...employee, meta: { ...employee.meta, search: { placeholder: "Cari nama / NIK / No. Reg / No. pengajuan..." } } },
      withoutSorting(nik),
      withoutSorting(registrationNumber),
      withFilter(position, options.positions),
      withFilter(subUnit, options.subUnits),
      withFilter(placementObject, options.placementObjects),
      withFilter(workGroup, options.workGroups),
      col.accessor("type", {
        header: "Jenis",
        enableSorting: false,
        meta: {
          filter: { options: REQUEST_TYPE_OPTIONS.filter((option) => WEB_REQUEST_TYPES.includes(option.value)).map(({ value, label }) => ({ value, label })) },
          nowrap: true,
        },
        cell: ({ getValue }) => <RequestTypeBadge type={getValue()} />,
      }),
      col.accessor("summary", {
        header: "Rincian",
        enableSorting: false,
        meta: { minWidth: "min-w-52" },
        cell: ({ row }) => (
          <div>
            <p className="text-fg-heading">{row.original.summary}</p>
            <p className="typo-body-s text-fg-tertiary">{row.original.number}</p>
          </div>
        ),
      }),
      col.accessor((request) => request.date_range.start, {
        id: "startDate",
        header: "Tanggal Mulai",
        meta: { nowrap: true },
        cell: ({ row }) => dateText(row.original.date_range.start, row.original.time_range?.start),
      }),
      col.accessor((request) => request.date_range.end, {
        id: "endDate",
        header: "Tanggal Selesai",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) => dateText(row.original.date_range.end, row.original.time_range?.end),
      }),
      col.accessor((request) => request.duration?.days ?? 0, {
        id: "duration",
        header: "Durasi",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) => durationLabel(row.original.duration),
      }),
      col.accessor((request) => request.submitted_at ?? "", {
        id: "submittedAt",
        header: "Diajukan",
        meta: { nowrap: true },
        cell: ({ row }) => (row.original.submitted_at ? shortDateTime(row.original.submitted_at) : dash),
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
      col.accessor("attachments_count", {
        header: "Lampiran",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) =>
          row.original.attachments_count > 0 ? (
            <Badge variant="neutral" dot={false}>
              <Paperclip />
              {row.original.attachment_label ?? `${row.original.attachments_count} berkas`}
            </Badge>
          ) : (
            dash
          ),
      }),
      col.accessor("status", {
        header: "Status",
        enableSorting: false,
        meta: { filter: { options: REQUEST_STATUS_OPTIONS.map(({ value, label }) => ({ value, label })) }, nowrap: true },
        cell: ({ getValue }) => {
          const option = requestStatusOption(getValue());
          return <Badge variant={option.tone}>{option.label}</Badge>;
        },
      }),
      col.display({
        id: "actions",
        header: "Aksi",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) =>
          canVerify(row.original.status) ? (
            <Button size="sm" asChild>
              <Link href={detailHref(row.original.id)}>Tinjau</Link>
            </Button>
          ) : (
            <Button size="sm" variant="outline" asChild>
              <Link href={detailHref(row.original.id)}>Lihat</Link>
            </Button>
          ),
      }),
    ],
  });
}

/** "Disetujui / 4 Nov 2026 09.20", "Belum memutuskan / menunggu sejak 3 Nov", "Ditolak / ..." */
function SupervisorDecision({ request }: { request: SelfServiceRequest }) {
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
  if (request.status === "cancelled") return dash;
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

