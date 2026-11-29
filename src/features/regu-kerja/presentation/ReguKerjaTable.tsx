"use client";

import { useMemo } from "react";
import Link from "next/link";
import { MapPin, MapPinOff } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";

import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  rowNumberColumn,
  toFilterOptions,
} from "@/components/shared/data-table";
import { ROTATION_MODE, ROTATION_MODES } from "../domain/schedule-rules";
import type { WorkGroupResource } from "../domain/work-group";

const col = createDataTableColumnHelper<WorkGroupResource>();

/** NIK ketua regu, diambil dari daftar anggota (data ketua hanya berisi id & nama). */
function leaderNik(group: WorkGroupResource): string | null {
  return group.members.find((member) => member.employee.id === group.leader?.employee_id)?.employee.nik ?? null;
}

/** Pilihan saringan dari isi data (nilai unik, urut abjad). */
const optionsFromValues = (values: string[]) => toFilterOptions([...new Set(values)].sort());

const locationLabel = (group: WorkGroupResource) => ((group.locations?.length ?? 0) > 0 ? `${group.locations!.length} lokasi` : "Belum Diatur");

/**
 * Kolom-kolom tabel Regu Kerja (11 kolom, desain v2 "Regu Kerja – Tabel Lengkap"):
 *
 *   No* | Nama Regu* (klik = detail) | Ketua Regu (+ NIK) | Subunit | Objek Penempatan | Pola Kerja | Rotasi |
 *   Lokasi Absen | Anggota | Slot | Aksi                                                      (* tetap saat digeser)
 *
 * Lebar kolom diatur supaya nama, NIK, dan lencana tidak terlipat per kata (desain v2 B.1).
 */
function createReguKerjaTableConfig(onDelete: (group: WorkGroupResource) => void) {
  const number = rowNumberColumn<WorkGroupResource>();
  return defineTableConfig<WorkGroupResource>({
    getRowId: (group) => group.id,
    emptyMessage: "Tidak ada regu kerja yang cocok dengan pencarian atau filter.",
    tableClassName: "min-w-[88rem]",
    stickyLabel: "Kolom No dan Nama Regu",
    columns: col.columns([
      { ...number, meta: { ...number.meta, width: "w-12 min-w-12 max-w-12", sticky: { left: "left-0" } } },

      col.accessor("name", {
        header: "Nama Regu",
        meta: { search: { placeholder: "Cari nama regu..." }, minWidth: "min-w-56", sticky: { left: "left-12", edge: true } },
        cell: ({ row }) => (
          <Link href={`/dashboard/jadwal/regu/${row.original.id}`} className="font-medium text-fg-link hover:underline">
            {row.original.name}
          </Link>
        ),
      }),

      col.accessor((group) => group.leader?.name ?? "", {
        id: "leader",
        header: "Ketua Regu",
        enableSorting: false,
        meta: { search: { placeholder: "Cari ketua..." }, minWidth: "min-w-44" },
        cell: ({ row }) =>
          row.original.leader ? (
            <>
              <p className="whitespace-nowrap text-fg-primary">{row.original.leader.name}</p>
              {leaderNik(row.original) && <p className="typo-body-s text-fg-tertiary">NIK {leaderNik(row.original)}</p>}
            </>
          ) : (
            <span className="text-fg-tertiary">Belum ada</span>
          ),
      }),

      col.accessor((group) => group.sub_unit.name, {
        id: "subUnit",
        header: "Subunit",
        meta: { filter: { options: optionsFromValues }, nowrap: true },
      }),

      col.accessor((group) => group.placement_object?.name ?? "-", {
        id: "placementObject",
        header: "Objek Penempatan",
        meta: { filter: { options: optionsFromValues }, nowrap: true },
      }),

      col.accessor((group) => group.work_pattern.name, {
        id: "pattern",
        header: "Pola Kerja",
        enableSorting: false,
        meta: { search: { placeholder: "Cari pola..." }, minWidth: "min-w-48", cellClassName: "text-fg-primary" },
      }),

      col.accessor("rotation_mode", {
        header: "Rotasi",
        meta: { filter: { options: toFilterOptions(ROTATION_MODES) }, nowrap: true },
        cell: ({ row }) =>
          row.original.rotation_mode === ROTATION_MODE.rotating ? (
            <Badge variant="info" dot={false}>
              Bergilir tiap {row.original.rotate_every_days} hari
            </Badge>
          ) : (
            <Badge variant="neutral" dot={false}>
              Tetap
            </Badge>
          ),
      }),

      col.accessor((group) => locationLabel(group), {
        id: "locations",
        header: "Lokasi Absen",
        meta: { filter: { options: optionsFromValues }, nowrap: true },
        cell: ({ row }) =>
          (row.original.locations?.length ?? 0) > 0 ? (
            <Badge variant="success" dot={false}>
              <MapPin />
              {locationLabel(row.original)}
            </Badge>
          ) : (
            <Badge variant="warning" dot={false}>
              <MapPinOff />
              Belum Diatur
            </Badge>
          ),
      }),

      col.accessor("active_member_count", {
        header: "Anggota",
        meta: { nowrap: true, alignRight: true },
        cell: ({ row }) => `${row.original.active_member_count} orang`,
      }),

      col.accessor("slot_count", {
        header: "Slot",
        enableSorting: false,
        meta: { nowrap: true, alignRight: true },
      }),

      actionsColumn<WorkGroupResource>({
        label: (group) => `Aksi untuk ${group.name}`,
        viewHref: (group) => `/dashboard/jadwal/regu/${group.id}`,
        editHref: (group) => `/dashboard/jadwal/regu/${group.id}/edit`,
        onDelete,
      }),
    ]),
  });
}

interface ReguKerjaTableProps {
  groups: WorkGroupResource[];
  onDelete: (group: WorkGroupResource) => void;
}

/** Tabel Regu Kerja. Cari, filter, urut, dan halaman diurus oleh DataTable. */
export function ReguKerjaTable({ groups, onDelete }: ReguKerjaTableProps) {
  // Konfigurasi dibuat sekali saja (bukan di setiap render) supaya tabel tidak di-reset.
  const config = useMemo(() => createReguKerjaTableConfig(onDelete), [onDelete]);

  return <DataTable config={config} data={groups} />;
}
