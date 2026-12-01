"use client";

import { useMemo } from "react";
import { Badge } from "@mestakara/ui/badge";

import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  rowNumberColumn,
  selectColumn,
  toFilterOptions,
  type RowSelection,
} from "@/components/shared/data-table";
import { BRM_LEVEL_ORDER, formatOptionalPositionTitle, getBrmLevel } from "@/features/jabatan";
import { BrmLevelBadge } from "@/features/jabatan/ui";

import { brmLevelNumber, shortEmploymentStatus } from "../domain/managed-employee-rules";
import type { AccountEmployeeOption } from "../domain/user-account";

const col = createDataTableColumnHelper<AccountEmployeeOption>();
const EMPTY = "-";

/** "BRM 3" -> "BRM-3" (sama dengan label filter); kosong -> "-". */
function brmLabel(level: string | null): string {
  const number = brmLevelNumber(level);
  return number === null ? EMPTY : getBrmLevel(number).label;
}

/** Pilihan filter dari isi kolom: unik, urut abjad. */
const uniqueSorted = (values: string[]) => toFilterOptions([...new Set(values)].sort());

/**
 * Kolom tabel Karyawan yang Dikelola (pola tabel Data Karyawan):
 *
 *   ☐ | No | Nama (cari, urut) | NIK (cari) | No. Registrasi (cari) | Subunit (filter) | Bidang (filter)
 *     | BRM Level (filter) | Jabatan (cari) | Status (filter)
 *
 * `subUnitName` diisi = kolom Subunit langsung tersaring ke subunit admin (Tambah Akun).
 */
function createManagedTableConfig(subUnitName: string | null, onFilteredRowsChange: (rows: AccountEmployeeOption[]) => void) {
  return defineTableConfig<AccountEmployeeOption>({
    getRowId: (option) => option.employee.id,
    emptyMessage: "Tidak ada karyawan yang cocok dengan pencarian atau filter.",
    tableClassName: "min-w-280",
    defaultSorting: [{ id: "name", desc: false }],
    defaultColumnFilters: subUnitName ? [{ id: "subUnit", value: { values: [subUnitName] } }] : [],
    onFilteredRowsChange,
    columns: col.columns([
      selectColumn<AccountEmployeeOption>((option) => option.employee.name),
      rowNumberColumn<AccountEmployeeOption>(),

      col.accessor((option) => option.employee.name, {
        id: "name",
        header: "Nama",
        meta: { search: { placeholder: "Cari nama..." } },
        cell: ({ getValue }) => <span className="font-medium text-fg-heading">{getValue()}</span>,
      }),

      col.accessor((option) => option.employee.nik ?? EMPTY, {
        id: "nik",
        header: "NIK",
        enableSorting: false,
        meta: { search: { placeholder: "Cari NIK..." }, nowrap: true },
      }),

      col.accessor((option) => option.employee.registration_number ?? EMPTY, {
        id: "registrationNumber",
        header: "No. Registrasi",
        enableSorting: false,
        meta: { search: { placeholder: "Cari no. reg..." }, nowrap: true },
      }),

      col.accessor((option) => option.employee.sub_unit?.name ?? EMPTY, {
        id: "subUnit",
        header: "Subunit",
        enableSorting: false,
        meta: { filter: { options: uniqueSorted } },
      }),

      col.accessor((option) => option.employee.division_name ?? EMPTY, {
        id: "division",
        header: "Bidang",
        enableSorting: false,
        meta: { filter: { options: uniqueSorted } },
      }),

      col.accessor((option) => brmLabel(option.brm_level), {
        id: "brmLevel",
        header: "BRM Level",
        enableSorting: false,
        meta: {
          filter: { options: toFilterOptions([...BRM_LEVEL_ORDER.map((level) => getBrmLevel(level).label), EMPTY]) },
          nowrap: true,
        },
        cell: ({ row }) => {
          const level = brmLevelNumber(row.original.brm_level);
          return level === null ? EMPTY : <BrmLevelBadge level={level} />;
        },
      }),

      col.accessor((option) => formatOptionalPositionTitle(option.employee.position_title, option.employee.position_description) ?? EMPTY, {
        id: "position",
        header: "Jabatan",
        enableSorting: false,
        meta: { search: { placeholder: "Cari jabatan..." } },
      }),

      col.accessor((option) => shortEmploymentStatus(option.employee.employment_status), {
        id: "status",
        header: "Status",
        enableSorting: false,
        meta: { filter: { options: uniqueSorted }, nowrap: true },
        cell: ({ getValue }) => (
          <Badge variant="neutral" dot={false}>
            {getValue()}
          </Badge>
        ),
      }),
    ]),
  });
}

/**
 * Tabel centang KARYAWAN YANG DIKELOLA. Cari, filter, urut, dan halaman (10 baris) diurus DataTable;
 * centang disimpan halaman pemakainya lewat `selection`.
 */
export function ManagedEmployeesTable({
  options,
  selection,
  subUnitName,
  onFilteredRowsChange,
}: {
  options: AccountEmployeeOption[];
  selection: RowSelection;
  /** Diisi = kolom Subunit tersaring ke subunit ini saat tabel tampil */
  subUnitName: string | null;
  /** Baris yang lolos saringan tabel (untuk tombol "Pilih Semua"). Kirim fungsi yang stabil (setState). */
  onFilteredRowsChange: (rows: AccountEmployeeOption[]) => void;
}) {
  const config = useMemo(
    () => createManagedTableConfig(subUnitName, onFilteredRowsChange),
    [subUnitName, onFilteredRowsChange],
  );
  return <DataTable config={config} data={options} selection={selection} />;
}
