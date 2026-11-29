"use client";

import { useMemo } from "react";
import { Badge } from "@mestakara/ui/badge";

import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  rowNumberColumn,
  toFilterOptions,
} from "@/components/shared/data-table";
import { isSuperadminRole, roleLabel, USER_ROLE } from "@/features/auth";
import { formatDateTime } from "@/lib/date";

import type { UserAccountResource } from "../domain/user-account";
import { AkunRowActions } from "./AkunRowActions";

const col = createDataTableColumnHelper<UserAccountResource>();
const ALL_SUB_UNITS = "Semua sub unit";

/**
 * Kolom tabel Manajemen Akun:
 *
 *   No | Nama + email (cari) | NIK (cari) | Peran (filter) | Sub Unit (filter) | Dikelola | Status (filter)
 *      | Login Terakhir (urut) | Aksi
 *
 * Dikelola: "Semua" untuk Superadmin, "50 karyawan" untuk Admin Sub Unit ("-" selama server belum mengirim).
 */
function createAkunTableConfig(onDelete: (account: UserAccountResource) => void) {
  return defineTableConfig<UserAccountResource>({
    getRowId: (account) => account.id,
    emptyMessage: "Tidak ada akun yang cocok dengan pencarian atau filter.",
    tableClassName: "min-w-220",
    columns: col.columns([
      rowNumberColumn<UserAccountResource>(),

      col.accessor((account) => `${account.name} ${account.email}`, {
        id: "name",
        header: "Nama",
        meta: { search: { placeholder: "Cari nama / email..." } },
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-fg-heading">{row.original.name}</p>
            <p className="typo-body-s text-fg-tertiary">{row.original.email}</p>
          </div>
        ),
      }),

      col.accessor((account) => account.nik ?? "-", {
        id: "nik",
        header: "NIK",
        meta: { search: { placeholder: "Cari NIK..." }, nowrap: true },
      }),

      col.accessor("role", {
        header: "Peran",
        meta: {
          filter: {
            options: [USER_ROLE.adminSdm, USER_ROLE.adminSubUnit].map((role) => ({ value: role, label: roleLabel(role) })),
          },
          nowrap: true,
        },
        cell: ({ getValue }) => (
          <Badge variant={isSuperadminRole(getValue()) ? "brand" : "info"} dot={false}>
            {roleLabel(getValue())}
          </Badge>
        ),
      }),

      col.accessor((account) => account.sub_unit?.name ?? ALL_SUB_UNITS, {
        id: "subUnit",
        header: "Sub Unit",
        meta: { filter: { options: (values) => toFilterOptions([...new Set(values)].sort()) }, nowrap: true },
      }),

      col.accessor(managedLabel, {
        id: "managed",
        header: "Dikelola",
        enableSorting: false,
        meta: { nowrap: true },
      }),

      col.accessor((account) => (account.is_active ? "Aktif" : "Nonaktif"), {
        id: "status",
        header: "Status",
        meta: { filter: { options: toFilterOptions(["Aktif", "Nonaktif"]) } },
        cell: ({ getValue }) => <Badge variant={getValue() === "Aktif" ? "success" : "neutral"}>{getValue()}</Badge>,
      }),

      col.accessor((account) => account.last_login_at ?? "", {
        id: "lastLogin",
        header: "Login Terakhir",
        meta: { nowrap: true, cellClassName: "text-fg-secondary" },
        cell: ({ getValue }) => (getValue() ? formatDateTime(getValue()) : <span className="text-fg-tertiary">Belum pernah</span>),
      }),

      col.display({
        id: "actions",
        header: "Aksi",
        enableSorting: false,
        meta: { width: "w-16" },
        cell: ({ row }) => <AkunRowActions account={row.original} onDelete={() => onDelete(row.original)} />,
      }),
    ]),
  });
}

/** Isi kolom Dikelola: "Semua" (Superadmin), "50 karyawan", atau "-" (belum dikirim server). */
function managedLabel(account: UserAccountResource): string {
  if (isSuperadminRole(account.role)) return "Semua";
  return account.managed_employees ? `${account.managed_employees.total} karyawan` : "-";
}

/** Tabel akun login. Cari, filter, urut, dan halaman diurus oleh DataTable. */
export function AkunTable({
  accounts,
  onDelete,
}: {
  accounts: UserAccountResource[];
  onDelete: (account: UserAccountResource) => void;
}) {
  const config = useMemo(() => createAkunTableConfig(onDelete), [onDelete]);
  return <DataTable config={config} data={accounts} />;
}
