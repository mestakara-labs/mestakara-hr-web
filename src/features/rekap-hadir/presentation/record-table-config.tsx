"use client";

import Link from "next/link";
import { CalendarSearch, Eye, FileClock, MoreHorizontal } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@mestakara/ui/dropdown-menu";

import {
  createDataTableColumnHelper,
  defineTableConfig,
  employeeColumns,
  selectColumn,
  type DataTableColumnDef,
  type FilterOption,
} from "@/components/shared/data-table";
import { REVIEW_STATUS_OPTIONS } from "@/features/absen-bertanda";

import type { AttendanceRecord, RecordClock } from "../domain/attendance-record";
import {
  CLOCK_NOTE_LABEL,
  CLOCK_NOTE_TONE,
  displayTime,
  MODE_LABEL,
  RECORD_FLAG_LABEL,
  RECORD_FLAG_TONE,
  RECORDER_LABEL,
  toOptions,
} from "../domain/attendance-record-rules";

const col = createDataTableColumnHelper<AttendanceRecord>();

/** Pilihan saringan dari data master (mode server: daftar tetap, tidak dari isi halaman). */
export interface RecordFilterOptions {
  positions: FilterOption[];
  subUnits: FilterOption[];
  placementObjects: FilterOption[];
  workGroups: FilterOption[];
}

interface RecordTableHandlers {
  onOpenDetail: (record: AttendanceRecord) => void;
  /** Buka sheet Detail Absen Manual (baris bertanda Manual) */
  onOpenManual: (manualId: string) => void;
  employeeHref: (employeeId: string) => string;
}

/** Ganti pilihan saringan satu kolom (kolom identitas bawaan mengambil pilihan dari isi data). */
function withFilter(column: DataTableColumnDef<AttendanceRecord>, options: FilterOption[]): DataTableColumnDef<AttendanceRecord> {
  // Server hanya bisa mengurutkan kolom tertentu, jadi kolom saringan tidak bisa diurutkan.
  return { ...column, enableSorting: false, meta: { ...column.meta, filter: { options } } };
}

/** Kolom NIK / No. Registrasi: kotak cari tetap ada (dikirim sebagai `search` server), tanpa urutan. */
function withoutSorting(column: DataTableColumnDef<AttendanceRecord>): DataTableColumnDef<AttendanceRecord> {
  return { ...column, enableSorting: false };
}

/** "Sel, 3 Nov 2026" */
function shortDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

/**
 * KONFIGURASI TABEL REKAP DAFTAR HADIR (23 kolom, desain v2 "Rekap Daftar Hadir – Tabel Lengkap"):
 *
 *   ☐* Karyawan* | NIK | No. Registrasi | Jabatan | Subunit | Objek Penempatan | Regu | Tanggal | Jenis Absen |
 *   Jam Masuk | Lokasi Masuk | Lat/Long Masuk | Jarak Masuk | Keterangan Masuk |
 *   Jam Pulang | Lokasi Pulang | Lat/Long Pulang | Jarak Pulang | Keterangan Pulang | Tanda | Pencatat | Tinjauan | Aksi
 *   (* tetap saat tabel digeser)
 *
 * Mode server: id kolom dipetakan ke parameter API di toRecordQuery (attendance-record-rules.ts).
 */
export function createRecordTableConfig(options: RecordFilterOptions, handlers: RecordTableHandlers) {
  const select = selectColumn<AttendanceRecord>((record) => `${record.employee.name} ${record.date}`);
  const [employee, nik, registrationNumber, position, subUnit, placementObject, workGroup] = employeeColumns<AttendanceRecord>({
    getEmployee: (record) => record.employee,
    nameHref: (record) => handlers.employeeHref(record.employee.id),
    sticky: { left: "left-10", edge: true },
    only: ["employee", "nik", "registrationNumber", "position", "subUnit", "placementObject", "workGroup"],
  });

  return defineTableConfig<AttendanceRecord>({
    getRowId: (record) => record.id,
    emptyMessage: "Tidak ada absen yang cocok dengan periode atau saringan.",
    tableClassName: "min-w-[180rem]",
    stickyLabel: "Kolom centang dan Karyawan",
    columns: [
      // Lebar kolom centang dikunci 2,5rem, supaya kolom Karyawan yang tetap (left-10) tidak menutupi kolom NIK.
      { ...select, meta: { ...select.meta, width: "w-10 min-w-10 max-w-10", sticky: { left: "left-0" } } },
      { ...employee, meta: { ...employee.meta, search: { placeholder: "Cari nama / NIK / No. Reg..." } } },
      withoutSorting(nik),
      withoutSorting(registrationNumber),
      withFilter(position, options.positions),
      withFilter(subUnit, options.subUnits),
      withFilter(placementObject, options.placementObjects),
      withFilter(workGroup, options.workGroups),
      col.accessor("date", {
        header: "Tanggal",
        meta: { nowrap: true },
        cell: ({ getValue }) => shortDate(getValue()),
      }),
      col.accessor("mode", {
        header: "Jenis Absen",
        enableSorting: false,
        meta: { filter: { options: toOptions(MODE_LABEL) }, nowrap: true },
        cell: ({ getValue }) => (
          <Badge variant={getValue() === "field_duty" ? "info" : "neutral"} dot={false}>
            {MODE_LABEL[getValue() as AttendanceRecord["mode"]]}
          </Badge>
        ),
      }),
      ...clockColumns("In", "Masuk", (record) => record.clock_in),
      ...clockColumns("Out", "Pulang", (record) => record.clock_out),
      col.accessor((record) => record.flags.join(","), {
        id: "flags",
        header: "Tanda",
        enableSorting: false,
        meta: { filter: { options: toOptions(RECORD_FLAG_LABEL) }, minWidth: "min-w-40" },
        cell: ({ row }) =>
          row.original.flags.length === 0 ? (
            <span className="text-fg-tertiary">-</span>
          ) : (
            <div className="flex flex-col items-start gap-1">
              {row.original.flags.map((flag) => (
                <Badge key={flag} variant={RECORD_FLAG_TONE[flag]} dot={false}>
                  {RECORD_FLAG_LABEL[flag]}
                </Badge>
              ))}
            </div>
          ),
      }),
      col.accessor((record) => record.recorded_by?.type ?? "", {
        id: "recordedBy",
        header: "Pencatat",
        enableSorting: false,
        meta: { filter: { options: toOptions(RECORDER_LABEL) }, nowrap: true },
        cell: ({ row }) => {
          const recorder = row.original.recorded_by;
          if (!recorder) return <span className="text-fg-tertiary">-</span>;
          return recorder.type === "self" ? "Mandiri" : (recorder.name ?? RECORDER_LABEL[recorder.type]);
        },
      }),
      col.accessor((record) => record.review?.status ?? "", {
        id: "review",
        header: "Tinjauan",
        enableSorting: false,
        meta: { filter: { options: REVIEW_STATUS_OPTIONS.map(({ value, label }) => ({ value, label })) }, nowrap: true },
        cell: ({ row }) => {
          const option = REVIEW_STATUS_OPTIONS.find((item) => item.value === row.original.review?.status);
          return option ? <Badge variant={option.tone}>{option.label}</Badge> : <span className="text-fg-tertiary">-</span>;
        },
      }),
      col.display({
        id: "actions",
        header: "Aksi",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Aksi untuk absen ${row.original.employee.name}`}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-56">
              <DropdownMenuLabel className="typo-body-s font-normal text-fg-tertiary">
                {row.original.employee.name} · {shortDate(row.original.date)}
              </DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => handlers.onOpenDetail(row.original)}>
                <Eye />
                Lihat Detail Absen
              </DropdownMenuItem>
              {row.original.manual_attendance_id && (
                <DropdownMenuItem onSelect={() => handlers.onOpenManual(row.original.manual_attendance_id!)}>
                  <FileClock />
                  Detail Absen Manual
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild>
                <Link href={handlers.employeeHref(row.original.employee.id)}>
                  <CalendarSearch />
                  Detail Absensi Karyawan
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      }),
    ],
  });
}

/** Lima kolom satu absen (masuk / pulang): Jam, Lokasi, Lat/Long, Jarak, Keterangan. */
function clockColumns(suffix: "In" | "Out", label: string, pick: (record: AttendanceRecord) => RecordClock | null) {
  const noteOptions = toOptions(CLOCK_NOTE_LABEL).filter((option) => (suffix === "In" ? option.value !== "no_clock_out" : true));

  return [
    col.accessor((record) => pick(record)?.time ?? "", {
      id: `clock${suffix}Time`,
      header: `Jam ${label}`,
      enableSorting: false,
      meta: { minWidth: "min-w-44" },
      cell: ({ row }) => {
        const clock = pick(row.original);
        if (!clock) return <span className="text-fg-tertiary">-</span>;
        return (
          <div>
            <p className="tabular-nums text-fg-heading">{displayTime(clock.time)}</p>
            <p className="typo-body-s text-fg-tertiary">
              {clock.time_source === "device"
                ? `jam HP · diterima ${clock.received_at ? new Date(clock.received_at).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "-"}`
                : "waktu server"}
            </p>
          </div>
        );
      },
    }),
    col.accessor((record) => pick(record)?.location_name ?? "", {
      id: `clock${suffix}Location`,
      header: `Lokasi ${label}`,
      enableSorting: false,
      meta: { minWidth: "min-w-44" },
      cell: ({ getValue }) => getValue() || <span className="text-fg-tertiary">-</span>,
    }),
    col.accessor((record) => pick(record)?.latitude ?? "", {
      id: `clock${suffix}Coordinates`,
      header: `Lat/Long ${label}`,
      enableSorting: false,
      cell: ({ row }) => {
        const clock = pick(row.original);
        if (clock?.latitude == null || clock.longitude == null) return <span className="text-fg-tertiary">-</span>;
        return (
          <div className="typo-body-s tabular-nums text-fg-secondary">
            <p>{clock.latitude.toFixed(6)}</p>
            <p>{clock.longitude.toFixed(6)}</p>
          </div>
        );
      },
    }),
    col.accessor((record) => pick(record)?.distance_m ?? -1, {
      id: `clock${suffix}Distance`,
      header: `Jarak ${label}`,
      meta: { nowrap: true },
      cell: ({ row }) => {
        const clock = pick(row.original);
        if (clock?.distance_m == null) return <span className="text-fg-tertiary">-</span>;
        const outside = clock.inside_area === false;
        return (
          <div>
            <p className={outside ? "text-fg-danger" : "text-fg-heading"}>{clock.distance_m} m</p>
            <p className="typo-body-s text-fg-tertiary">
              {outside ? `di luar area${clock.accuracy_m ? ` · akurasi ${clock.accuracy_m} m` : ""}` : "dalam area"}
            </p>
          </div>
        );
      },
    }),
    col.accessor((record) => pick(record)?.note.code ?? "", {
      id: `clock${suffix}Note`,
      header: `Keterangan ${label}`,
      enableSorting: false,
      meta: { filter: { options: noteOptions }, minWidth: "min-w-40" },
      cell: ({ row }) => {
        const clock = pick(row.original);
        const shift = row.original.shift;
        if (!clock) {
          // Sudah masuk tetapi tidak absen pulang.
          return suffix === "Out" && row.original.clock_in ? (
            <Badge variant="danger" dot={false}>
              Tidak Absen Pulang
            </Badge>
          ) : (
            <span className="text-fg-tertiary">-</span>
          );
        }
        return (
          <div className="flex flex-col items-start gap-0.5">
            <Badge variant={CLOCK_NOTE_TONE[clock.note.code]} dot={false}>
              {clock.note.label}
            </Badge>
            {shift && (
              <span className="typo-body-s text-fg-tertiary">
                {row.original.mode === "field_duty" ? "dinas luar" : "shift"} {displayTime(shift.start)}–{displayTime(shift.end)}
              </span>
            )}
          </div>
        );
      },
    }),
  ];
}
