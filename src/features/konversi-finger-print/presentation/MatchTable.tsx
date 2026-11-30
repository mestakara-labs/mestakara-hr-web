"use client";

import { useMemo } from "react";
import { Check, CircleCheck, CircleX, Clock, EyeOff, Link2, TriangleAlert, Undo2, UserSearch } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";

import { createDataTableColumnHelper, DataTable, defineTableConfig, toFilterOptions } from "@/components/shared/data-table";

import type { MatchRow } from "../domain/fingerprint-conversion";
import { MATCH_METHOD_INFO, MATCH_RESULT_INFO, type PendingMapping } from "../domain/fingerprint-rules";

import { TwoLine } from "./TwoLine";

/** Baris tabel = hasil server + pilihan admin yang belum disimpan (bila ada). */
export interface MatchTableRow extends MatchRow {
  pending: PendingMapping | null;
}

/** Aksi per baris (ikut di data baris, supaya konfigurasi tabel tidak dibuat ulang). */
export interface MatchRowHandlers {
  /** Nama berbeda: orangnya memang benar */
  onConfirm: (row: MatchTableRow) => void;
  /** Nama berbeda / ID tidak dikenal: pilih karyawan lain */
  onPick: (row: MatchTableRow) => void;
  onIgnore: (row: MatchTableRow) => void;
  onUndo: (row: MatchTableRow) => void;
}

const RESULT_ICON = {
  auto_registration: CircleCheck,
  saved_mapping: Link2,
  name_mismatch: TriangleAlert,
  unknown: CircleX,
} as const;

/** Baris yang dikirim ke DataTable: baris + aksinya. */
type GridRow = MatchTableRow & { actions: MatchRowHandlers };

const col = createDataTableColumnHelper<GridRow>();

/**
 * Kolom tabel Cocokkan Karyawan:
 *
 *   ID Mesin | Nama di Mesin | Karyawan di Sistem | Status Karyawan | Subunit | Hari Scan | Hasil Pencocokan | Aksi
 *   Aksi: nama berbeda -> [✓ Benar] [Ganti]; ID tidak dikenal -> [Pilih] [Abaikan]; belum disimpan -> [Urungkan]
 */
function createConfig(readOnly: boolean) {
  return defineTableConfig<GridRow>({
    getRowId: (row) => row.machine_id,
    emptyMessage: "Tidak ada ID mesin pada saringan ini.",
    tableClassName: "min-w-260",
    columns: col.columns([
      col.accessor("machine_id", {
        header: "ID Mesin",
        meta: { search: { placeholder: "Cari ID..." }, width: "w-28", nowrap: true },
      }),

      col.accessor("machine_name", {
        header: "Nama di Mesin",
        meta: { search: { placeholder: "Cari nama..." }, nowrap: true },
      }),

      col.accessor((row) => (row.pending ? (row.pending.employee?.name ?? "Diabaikan") : (row.employee?.name ?? "")), {
        id: "employee",
        header: "Karyawan di Sistem",
        enableSorting: false,
        meta: { search: { placeholder: "Cari karyawan..." }, minWidth: "min-w-52" },
        cell: ({ row }) => {
          const { pending, employee } = row.original;
          const shown = pending ? pending.employee : employee;
          if (pending && !shown) return <span className="typo-body-s text-fg-tertiary">Diabaikan (scan tidak dipakai)</span>;
          if (!shown) return <span className="typo-body-s text-fg-tertiary">Belum dipilih</span>;
          return <TwoLine strong main={shown.name} sub={`No. Reg ${shown.registration_number}`} />;
        },
      }),

      col.accessor((row) => (row.pending ? row.pending.employee : row.employee)?.employment_status ?? "—", {
        id: "employment_status",
        header: "Status Karyawan",
        enableSorting: false,
        meta: { filter: { options: toFilterOptions }, nowrap: true },
      }),

      col.accessor((row) => (row.pending ? row.pending.employee : row.employee)?.sub_unit_name ?? "—", {
        id: "sub_unit",
        header: "Subunit",
        enableSorting: false,
        meta: { filter: { options: toFilterOptions }, nowrap: true },
      }),

      col.accessor("scan_days", {
        header: "Hari Scan",
        meta: { alignRight: true, nowrap: true },
      }),

      col.accessor((row) => (row.pending ? "Belum disimpan" : MATCH_RESULT_INFO[row.result].label), {
        id: "result",
        header: "Hasil Pencocokan",
        enableSorting: false,
        meta: { filter: { options: toFilterOptions }, nowrap: true },
        cell: ({ row }) => <ResultBadge row={row.original} />,
      }),

      col.display({
        id: "actions",
        header: "Aksi",
        meta: { nowrap: true },
        cell: ({ row }) => (readOnly ? null : <RowActions row={row.original} handlers={row.original.actions} />),
      }),
    ]),
  });
}

function ResultBadge({ row }: { row: MatchTableRow }) {
  if (row.pending) {
    return (
      <div className="flex flex-col items-start gap-0.5">
        <Badge variant="warning">
          <Clock />
          Belum disimpan
        </Badge>
        <span className="typo-body-s text-fg-tertiary">{MATCH_METHOD_INFO[row.pending.method].pendingNote}</span>
      </div>
    );
  }

  const info = MATCH_RESULT_INFO[row.result];
  const Icon = row.result in RESULT_ICON ? RESULT_ICON[row.result as keyof typeof RESULT_ICON] : null;
  return (
    <Badge variant={info.tone}>
      {Icon && <Icon />}
      {info.label}
    </Badge>
  );
}

function RowActions({ row, handlers }: { row: MatchTableRow; handlers: MatchRowHandlers }) {
  if (row.pending) {
    return (
      <Button variant="ghost" size="sm" onClick={() => handlers.onUndo(row)}>
        <Undo2 />
        Urungkan
      </Button>
    );
  }

  if (row.result === "name_mismatch") {
    return (
      <div className="flex gap-1.5">
        <Button variant="tonal" size="sm" onClick={() => handlers.onConfirm(row)}>
          <Check />
          Benar
        </Button>
        <Button variant="outline" size="sm" onClick={() => handlers.onPick(row)}>
          <UserSearch />
          Ganti
        </Button>
      </div>
    );
  }

  if (row.result === "unknown") {
    return (
      <div className="flex gap-1.5">
        <Button variant="outline" size="sm" onClick={() => handlers.onPick(row)}>
          <UserSearch />
          Pilih
        </Button>
        <Button variant="ghost" size="sm" onClick={() => handlers.onIgnore(row)}>
          <EyeOff />
          Abaikan
        </Button>
      </div>
    );
  }

  return null;
}

interface MatchTableProps {
  rows: MatchTableRow[];
  handlers: MatchRowHandlers;
  readOnly: boolean;
}

/**
 * Tabel Cocokkan Karyawan. Konfigurasi dibuat SEKALI (supaya cari, saring, & halaman tidak ter-reset saat
 * admin memilih); aksi terbaru ikut di setiap baris data.
 */
export function MatchTable({ rows, handlers, readOnly }: MatchTableProps) {
  const config = useMemo(() => createConfig(readOnly), [readOnly]);
  const data = useMemo(() => rows.map((row) => ({ ...row, actions: handlers })), [rows, handlers]);

  return <DataTable config={config} data={data} />;
}
