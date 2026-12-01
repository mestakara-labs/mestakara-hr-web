"use client";

import { useMemo, useState } from "react";
import { MessageSquareText, VenetianMask } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";

import {
  createDataTableColumnHelper,
  defineTableConfig,
  EmployeeNameCell,
  ServerDataTable,
  type DataTableColumnDef,
  type ServerTableQuery,
} from "@/components/shared/data-table";
import { PageError } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { formatDate } from "@/lib/date";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import { MOODS, NOTE_STATUS_OPTIONS, NOTE_TAGS, noteStatusOption } from "../domain/mood-rules";
import type { WellbeingNote, WellbeingNoteQuery } from "../domain/wellbeing";
import { moodModule } from "../mood.factory";
import { MoodBadge } from "./MoodCharts";

const NOTES_PER_PAGE = 10;
const col = createDataTableColumnHelper<WellbeingNote>();
const EMPTY = "-";

interface NotesTableSectionProps {
  /** Filter tab (periode, subunit, regu) */
  filter: Pick<WellbeingNoteQuery, "from" | "to" | "sub_unit_id" | "work_group_id">;
  /** Buka curhat di sheet (membaca & mencatat tindak lanjut) */
  onOpen: (noteId: string) => void;
  /** Naik setiap kali curhat diubah di sheet, supaya tabel dimuat ulang */
  refreshKey: number;
}

/** Keadaan tabel -> query API /wellbeing/notes (setiap saringan boleh beberapa nilai). */
function toNoteQuery(filter: NotesTableSectionProps["filter"], table: ServerTableQuery | null): WellbeingNoteQuery {
  const values = (columnId: string) => table?.filters[columnId]?.values ?? [];
  return {
    ...filter,
    status: values("status"),
    mood: values("mood"),
    tag: values("tags"),
    // Kolom Karyawan: "anonymous" -> 1, "named" -> 0 (kode server).
    anonymous: values("sender").map((value) => (value === "anonymous" ? "1" : "0")),
    search: table?.filters.text?.search ?? "",
    page: table?.page ?? 1,
    per_page: table?.per_page ?? NOTES_PER_PAGE,
  };
}

/**
 * DAFTAR CURHAT (desain v2, tab Mood & Curhat), urut dari yang terbaru:
 *
 *   Karyawan* | NIK | No. Registrasi | Jabatan | Subunit | Objek Penempatan | Regu | Waktu | Absen | Mood | Isi Curhat |
 *   Topik | Status | Batas Tindak Lanjut | Aksi                                     (* tetap saat tabel digeser)
 *
 * Curhat ANONIM: "Anonim · identitas disembunyikan"; hanya Subunit yang tampil (identitas tidak pernah dikirim server).
 * Membuka daftar tidak dicatat; membuka satu curhat (sheet) dicatat di log akses.
 */
export function NotesTableSection({ filter, onOpen, refreshKey }: NotesTableSectionProps) {
  const [tableQuery, setTableQuery] = useState<ServerTableQuery | null>(null);
  const query = toNoteQuery(filter, tableQuery);
  const page = useLoad(
    () => (tableQuery ? moodModule.repository.listNotes(query) : Promise.resolve(null)),
    [JSON.stringify(query), tableQuery !== null, refreshKey],
  );
  const config = useMemo(() => createNotesTableConfig(onOpen), [onOpen]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daftar Curhat</CardTitle>
        <CardDescription>Diurutkan dari yang terbaru. Klik Buka untuk membaca dan mencatat tindak lanjut.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {page.error && <PageError message={page.error} />}
        <ServerDataTable
          config={config}
          rows={page.data?.items ?? []}
          rowCount={page.data?.meta.total ?? 0}
          onQueryChange={setTableQuery}
          loading={page.loading || page.refreshing}
        />
      </CardContent>
    </Card>
  );
}

/** Kolom identitas: kosong ("-") untuk curhat anonim. */
function identityColumn(
  id: string,
  header: string,
  pick: (note: WellbeingNote) => string | null | undefined,
): DataTableColumnDef<WellbeingNote> {
  return col.accessor((note) => pick(note) ?? "", {
    id,
    header,
    enableSorting: false,
    meta: { nowrap: true },
    cell: ({ getValue }) => getValue() || <span className="text-fg-tertiary">{EMPTY}</span>,
  });
}

function createNotesTableConfig(onOpen: (noteId: string) => void) {
  return defineTableConfig<WellbeingNote>({
    getRowId: (note) => note.id,
    emptyMessage: "Tidak ada curhat untuk periode atau saringan ini.",
    tableClassName: "min-w-[140rem]",
    stickyLabel: "Kolom Karyawan",
    columns: [
      col.accessor((note) => note.employee?.name ?? "Anonim", {
        id: "sender",
        header: "Karyawan",
        enableSorting: false,
        meta: {
          filter: {
            options: [
              { value: "named", label: "Bernama" },
              { value: "anonymous", label: "Anonim" },
            ],
          },
          nowrap: true,
          minWidth: "min-w-52",
          sticky: { left: "left-0", edge: true },
        },
        cell: ({ row }) =>
          row.original.employee ? (
            <EmployeeNameCell employee={row.original.employee} />
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-full bg-subtle text-fg-tertiary">
                <VenetianMask className="size-4" />
              </span>
              <div>
                <p className="font-medium text-fg-heading">Anonim</p>
                <p className="typo-body-s text-fg-tertiary">identitas disembunyikan</p>
              </div>
            </div>
          ),
      }),
      identityColumn("nik", "NIK", (note) => note.employee?.nik),
      identityColumn("registrationNumber", "No. Registrasi", (note) => note.employee?.registration_number),
      identityColumn("position", "Jabatan", (note) =>
        formatOptionalPositionTitle(note.employee?.position_title, note.employee?.position_description),
      ),
      identityColumn("subUnit", "Subunit", (note) => note.employee?.sub_unit?.name ?? note.sub_unit_name),
      identityColumn("placementObject", "Objek Penempatan", (note) => note.employee?.placement_object_name),
      identityColumn("workGroup", "Regu", (note) => note.employee?.work_group_name),
      col.accessor((note) => note.received.date, {
        id: "received",
        header: "Waktu",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) => (
          <div>
            <p>{formatDate(row.original.received.date)}</p>
            <p className="typo-body-s text-fg-tertiary">{row.original.received.time ?? row.original.received.part_of_day}</p>
          </div>
        ),
      }),
      col.accessor("event_type", {
        header: "Absen",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ getValue }) => (getValue() === "clock_in" ? "Masuk" : "Pulang"),
      }),
      col.accessor((note) => note.mood ?? "", {
        id: "mood",
        header: "Mood",
        enableSorting: false,
        meta: { filter: { options: MOODS.map((mood) => ({ value: mood.value, label: mood.label })) }, nowrap: true },
        cell: ({ row }) => <MoodBadge mood={row.original.mood} />,
      }),
      col.accessor("text", {
        header: "Isi Curhat",
        enableSorting: false,
        meta: { search: { placeholder: "Cari isi curhat..." }, minWidth: "min-w-80" },
        cell: ({ getValue }) => <p className="line-clamp-2 typo-body-s">{getValue() || "(hanya topik)"}</p>,
      }),
      col.accessor((note) => note.tags.join(","), {
        id: "tags",
        header: "Topik",
        enableSorting: false,
        meta: { filter: { options: NOTE_TAGS.map((tag) => ({ value: tag, label: tag })) }, minWidth: "min-w-48" },
        cell: ({ row }) =>
          row.original.tags.length === 0 ? (
            <span className="text-fg-tertiary">{EMPTY}</span>
          ) : (
            <div className="flex flex-wrap gap-1">
              {row.original.tags.map((tag) => (
                <Badge key={tag} variant="neutral" dot={false}>
                  {tag}
                </Badge>
              ))}
            </div>
          ),
      }),
      col.accessor("status", {
        header: "Status",
        enableSorting: false,
        meta: { filter: { options: NOTE_STATUS_OPTIONS.map(({ value, label }) => ({ value, label })) }, nowrap: true },
        cell: ({ getValue }) => {
          const status = noteStatusOption(getValue());
          return <Badge variant={status.tone}>{status.label}</Badge>;
        },
      }),
      col.accessor((note) => note.due_at ?? "", {
        id: "dueAt",
        header: "Batas Tindak Lanjut",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ getValue }) => (getValue() ? formatDate(getValue().slice(0, 10)) : <span className="text-fg-tertiary">{EMPTY}</span>),
      }),
      col.display({
        id: "actions",
        header: "Aksi",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) => (
          <Button variant="outline" size="sm" onClick={() => onOpen(row.original.id)}>
            <MessageSquareText />
            Buka
          </Button>
        ),
      }),
    ],
  });
}
