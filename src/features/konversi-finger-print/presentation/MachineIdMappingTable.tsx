"use client";

import { useMemo } from "react";
import { Eye, EyeOff, Link2, MoreVertical, Unlink, UserSearch } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@mestakara/ui/dropdown-menu";

import { createDataTableColumnHelper, DataTable, defineTableConfig, toFilterOptions } from "@/components/shared/data-table";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import { MATCH_METHOD_INFO } from "../domain/fingerprint-rules";
import type { MachineIdMapping } from "../domain/machine-id-mapping";

import { formatShortDateTime, TwoLine } from "./TwoLine";

const col = createDataTableColumnHelper<MachineIdMapping>();

interface MappingTableHandlers {
  freshConversionId: string | null;
  onShowHistory: (id: string) => void;
  onEdit: (mapping: MachineIdMapping) => void;
  onRelease: (mapping: MachineIdMapping) => void;
  onIgnore: (mapping: MachineIdMapping) => void;
}

/** Label cara cocok; baris tanpa cara cocok = otomatis lewat No. Registrasi. */
function methodLabel(mapping: MachineIdMapping): string {
  return mapping.match_method ? MATCH_METHOD_INFO[mapping.match_method].label : "Otomatis · No. Reg";
}

/**
 * Kolom tabel Pemetaan ID Mesin:
 *
 *   ID Mesin (Baru) | Nama di Mesin | Karyawan | No. Reg | Subunit | Cara Cocok | Disimpan | ⋮
 */
function createConfig({ freshConversionId, onShowHistory, onEdit, onRelease, onIgnore }: MappingTableHandlers) {
  return defineTableConfig<MachineIdMapping>({
    getRowId: (mapping) => mapping.id ?? `auto-${mapping.machine_id}`,
    emptyMessage: "Belum ada pemetaan pada saringan ini.",
    tableClassName: "min-w-240",
    columns: col.columns([
      col.accessor("machine_id", {
        header: "ID Mesin",
        meta: { search: { placeholder: "Cari ID..." }, width: "w-32", nowrap: true },
        cell: ({ row }) => {
          const mapping = row.original;
          const isFresh = freshConversionId !== null && mapping.origin_conversion?.id === freshConversionId;
          return (
            <span className="flex items-center gap-1.5">
              {/* Klik ID = Riwayat Pemetaan. Baris otomatis tidak punya riwayat. */}
              {mapping.id ? (
                <button
                  type="button"
                  className="typo-label-m text-fg-link hover:underline"
                  onClick={() => mapping.id && onShowHistory(mapping.id)}
                >
                  {mapping.machine_id}
                </button>
              ) : (
                <span className="typo-body-s">{mapping.machine_id}</span>
              )}
              {isFresh && <Badge variant="warning">Baru</Badge>}
            </span>
          );
        },
      }),

      col.accessor("machine_name", {
        header: "Nama di Mesin",
        meta: { search: { placeholder: "Cari nama..." }, nowrap: true },
      }),

      col.accessor((mapping) => mapping.employee?.name ?? "Diabaikan", {
        id: "employee",
        header: "Karyawan",
        meta: { search: { placeholder: "Cari karyawan..." }, minWidth: "min-w-52" },
        cell: ({ row }) => {
          const employee = row.original.employee;
          if (!employee) return <span className="typo-body-s text-fg-tertiary">Diabaikan (scan tidak dipakai)</span>;
          return (
            <TwoLine
              strong
              main={employee.name}
              sub={[employee.employment_status, formatOptionalPositionTitle(employee.position_name, employee.position_description)].filter(Boolean).join(" · ")}
            />
          );
        },
      }),

      col.accessor((mapping) => mapping.employee?.registration_number ?? "—", {
        id: "registration_number",
        header: "No. Reg",
        enableSorting: false,
        meta: { nowrap: true },
      }),

      col.accessor((mapping) => mapping.employee?.sub_unit_name ?? "—", {
        id: "sub_unit",
        header: "Subunit",
        enableSorting: false,
        meta: { filter: { options: (values) => toFilterOptions(values) }, nowrap: true },
      }),

      col.accessor(methodLabel, {
        id: "match_method",
        header: "Cara Cocok",
        enableSorting: false,
        meta: { filter: { options: (values) => toFilterOptions(values) }, nowrap: true },
        cell: ({ row, getValue }) => {
          const method = row.original.match_method;
          return (
            <Badge variant={method ? MATCH_METHOD_INFO[method].tone : "success"}>
              {method === "ignored" ? <EyeOff /> : <Link2 />}
              {getValue()}
            </Badge>
          );
        },
      }),

      col.accessor((mapping) => mapping.created_at ?? "", {
        id: "created_at",
        header: "Disimpan",
        meta: { nowrap: true },
        cell: ({ row }) => {
          const mapping = row.original;
          if (!mapping.created_at) return <span className="typo-body-s text-fg-tertiary">—</span>;
          return (
            <TwoLine
              main={formatShortDateTime(mapping.created_at)}
              sub={[mapping.created_by?.name, mapping.origin_conversion?.label].filter(Boolean).join(" · ")}
            />
          );
        },
      }),

      col.display({
        id: "actions",
        header: "",
        meta: { width: "w-12" },
        cell: ({ row }) => {
          const mapping = row.original;
          // Baris otomatis tidak tersimpan, jadi tidak bisa diubah dari sini.
          if (!mapping.id) return null;
          const isIgnored = mapping.match_method === "ignored";
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Aksi untuk ID mesin ${mapping.machine_id}`}>
                  <MoreVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => onEdit(mapping)}>
                  <UserSearch />
                  Ubah Karyawan
                </DropdownMenuItem>
                {!isIgnored && (
                  <DropdownMenuItem onSelect={() => onIgnore(mapping)}>
                    <EyeOff />
                    Abaikan ID Ini
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant={isIgnored ? "default" : "destructive"} onSelect={() => onRelease(mapping)}>
                  {isIgnored ? <Eye /> : <Unlink />}
                  {isIgnored ? "Pakai Lagi ID Ini" : "Lepas Pasangan"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      }),
    ]),
  });
}

interface MachineIdMappingTableProps extends MappingTableHandlers {
  mappings: MachineIdMapping[];
  loading: boolean;
}

/** Tabel Pemetaan ID Mesin (cari & saring di judul kolom). */
export function MachineIdMappingTable({
  mappings,
  loading,
  freshConversionId,
  onShowHistory,
  onEdit,
  onRelease,
  onIgnore,
}: MachineIdMappingTableProps) {
  // Pegangan aksi diteruskan lewat ref-like closure; konfigurasi dibuat ulang hanya bila tanda "Baru" berubah.
  const config = useMemo(
    () => createConfig({ freshConversionId, onShowHistory, onEdit, onRelease, onIgnore }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fungsi aksi dari induk berisi setState / pemanggil repository yang tetap
    [freshConversionId],
  );

  return <DataTable config={config} data={mappings} loading={loading} />;
}
