"use client";

import Link from "next/link";
import type { RowData } from "@tanstack/react-table";
import { Avatar, AvatarFallback, AvatarImage } from "@mestakara/ui/avatar";

import { getInitials } from "@/lib/initials";
import type { EmployeeIdentity } from "@/types/api/employee-identity";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import { toFilterOptions } from "./columnPresets";
import { createDataTableColumnHelper, type DataTableColumnDef } from "./dataTableFeatures";
import type { StickyColumn } from "./sticky";

/** Tulisan untuk nilai kosong di kolom identitas. */
const EMPTY = "-";

/** Id kolom identitas, urut seperti di desain. */
export const EMPLOYEE_COLUMN_IDS = [
  "employee",
  "nik",
  "registrationNumber",
  "employmentStatus",
  "position",
  "division",
  "subUnit",
  "placementObject",
  "workGroup",
] as const;

export type EmployeeColumnId = (typeof EMPLOYEE_COLUMN_IDS)[number];

/** Pilihan saringan yang mengikuti isi data: semua nilai yang ada, urut abjad. */
const optionsFromData = (values: string[]) => toFilterOptions([...new Set(values.filter(Boolean))].sort());

interface EmployeeColumnsOptions<TRow> {
  /** Cara mengambil identitas karyawan dari satu baris, mis. (row) => row.employee */
  getEmployee: (row: TRow) => EmployeeIdentity;
  /** Alamat yang dibuka saat nama diklik, mis. (row) => `/dashboard/upah/daftar-upah/${row.employee.id}` ; undefined = nama tidak bisa diklik */
  nameHref?: (row: TRow) => string | undefined;
  /**
   * Kolom Karyawan dibuat tetap saat tabel digeser. Bawaannya { left: "left-0", edge: true };
   * isi false untuk memakai pembekuan otomatis DataTable (TableConfig.freezeColumn, mengukur kolom di depannya);
   * isi { left: "left-10", edge: true } bila ada kolom centang di depannya, atau false agar tidak tetap.
   */
  sticky?: StickyColumn | false;
  /**
   * Hanya kolom ini, dengan urutan ini, mis. ["employee", "nik", "registrationNumber"].
   * Kosong = kesembilan kolom. Kolom lain fitur (mis. Email) disisipkan sendiri di antaranya.
   */
  only?: EmployeeColumnId[];
}

/**
 * KOLOM IDENTITAS KARYAWAN yang seragam (desain v2, pola bersama B.1):
 *
 *   Karyawan ↕          NIK         No. Registrasi  Status Karyawan ⏷  Jabatan ⏷  Bidang ⏷  Subunit ⏷  Objek Penempatan ⏷  Regu ⏷
 *   [cari nama...]      [cari...]   [cari...]
 *   (SR) Siti Rahmawati 2026010112  0107012         Karyawan Casual    Pemetik Teh ...
 *
 * Hasilnya 9 kolom; sisipkan ke daftar kolom fitur dengan spread:
 *
 *   col.columns([selectColumn(...), ...employeeColumns({ getEmployee: (row) => row.employee, sticky: { left: "left-10", edge: true } }), ...])
 *
 * Nama, NIK, dan No. Registrasi punya kotak cari; kolom lainnya saringan centang dari isi data.
 * `only` = ambil sebagian kolom saja (urutan mengikuti `only`), mis. untuk menyisipkan kolom Email di tengah.
 * Untuk tabel yang dihalamankan server (tanpa DataTable), pakai EmployeeNameCell saja.
 */
export function employeeColumns<TRow extends RowData>({
  getEmployee,
  nameHref,
  sticky = { left: "left-0", edge: true },
  only,
}: EmployeeColumnsOptions<TRow>): DataTableColumnDef<TRow>[] {
  const col = createDataTableColumnHelper<TRow>();
  const text = (value: string | null | undefined) => value ?? "";

  const columns: Record<EmployeeColumnId, DataTableColumnDef<TRow>> = {
    employee: col.accessor((row) => getEmployee(row).name, {
      id: "employee",
      header: "Karyawan",
      meta: { search: { placeholder: "Cari nama..." }, nowrap: true, minWidth: "min-w-52", sticky: sticky || undefined },
      cell: ({ row }) => <EmployeeNameCell employee={getEmployee(row.original)} href={nameHref?.(row.original)} />,
    }),
    nik: col.accessor((row) => text(getEmployee(row).nik), {
      id: "nik",
      header: "NIK",
      enableSorting: false,
      meta: { search: { placeholder: "Cari NIK..." }, nowrap: true, minWidth: "min-w-44" },
      cell: ({ getValue }) => getValue() || EMPTY,
    }),
    registrationNumber: col.accessor((row) => text(getEmployee(row).registration_number), {
      id: "registrationNumber",
      header: "No. Registrasi",
      enableSorting: false,
      meta: { search: { placeholder: "Cari No. Reg..." }, nowrap: true, minWidth: "min-w-44" },
      cell: ({ getValue }) => getValue() || EMPTY,
    }),
    employmentStatus: col.accessor((row) => text(getEmployee(row).employment_status), {
      id: "employmentStatus",
      header: "Status Karyawan",
      meta: { filter: { options: optionsFromData }, nowrap: true },
      cell: ({ getValue }) => getValue() || EMPTY,
    }),
    // "Supervisor (F&B)": keterangan jabatan ikut, supaya jabatan bernama sama bisa dibedakan.
    position: col.accessor(
      (row) => {
        const employee = getEmployee(row);
        return text(formatOptionalPositionTitle(employee.position_title, employee.position_description));
      },
      {
        id: "position",
        header: "Jabatan",
        meta: { filter: { options: optionsFromData }, minWidth: "min-w-40" },
        cell: ({ getValue }) => getValue() || EMPTY,
      },
    ),
    division: col.accessor((row) => text(getEmployee(row).division_name), {
      id: "division",
      header: "Bidang",
      meta: { filter: { options: optionsFromData }, nowrap: true },
      cell: ({ getValue }) => getValue() || EMPTY,
    }),
    subUnit: col.accessor((row) => text(getEmployee(row).sub_unit?.name), {
      id: "subUnit",
      header: "Subunit",
      meta: { filter: { options: optionsFromData }, nowrap: true },
      cell: ({ getValue }) => getValue() || EMPTY,
    }),
    placementObject: col.accessor((row) => text(getEmployee(row).placement_object_name), {
      id: "placementObject",
      header: "Objek Penempatan",
      meta: { filter: { options: optionsFromData }, nowrap: true },
      cell: ({ getValue }) => getValue() || EMPTY,
    }),
    workGroup: col.accessor((row) => text(getEmployee(row).work_group_name), {
      id: "workGroup",
      header: "Regu",
      meta: { filter: { options: optionsFromData }, nowrap: true },
      cell: ({ getValue }) => getValue() || EMPTY,
    }),
  };

  return (only ?? EMPLOYEE_COLUMN_IDS).map((id) => columns[id]);
}

/**
 * Sel KARYAWAN: foto/inisial + nama (bisa diklik bila ada `href`).
 *
 *   (SR) Siti Rahmawati
 */
export function EmployeeNameCell({ employee, href }: { employee: Pick<EmployeeIdentity, "name" | "photo_url">; href?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar size="sm">
        {employee.photo_url && <AvatarImage src={employee.photo_url} alt={`Foto ${employee.name}`} />}
        <AvatarFallback>{getInitials(employee.name)}</AvatarFallback>
      </Avatar>
      {href ? (
        <Link href={href} className="font-medium whitespace-nowrap text-fg-link hover:underline">
          {employee.name}
        </Link>
      ) : (
        <span className="font-medium whitespace-nowrap text-fg-heading">{employee.name}</span>
      )}
    </div>
  );
}
