"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, Download, Eye, FileDown, MoreVertical, Undo2 } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@mestakara/ui/dropdown-menu";

import { createDataTableColumnHelper, DataTable, defineTableConfig } from "@/components/shared/data-table";
import { formatFileSize } from "@/lib/file-rules";

import { konversiFingerPrintModule } from "../konversi-finger-print.factory";
import type { FingerprintConversion } from "../domain/fingerprint-conversion";
import {
  categoryLabel,
  conversionStatusOf,
  exportTargetsOf,
  formatCount,
  formatPeriod,
  resumeStepOf,
  wizardUrl,
} from "../domain/fingerprint-rules";

import { downloadResultFile, downloadWithToast } from "./ResultDownloadButtons";
import { formatShortDateTime, TwoLine } from "./TwoLine";

const col = createDataTableColumnHelper<FingerprintConversion>();

/** Angka atau "—" bila belum ada (draf belum diterapkan). */
function countOrDash(value: number | null): string {
  return value === null ? "—" : formatCount(value);
}

/**
 * Kolom tabel Riwayat Konversi:
 *
 *   Diunggah | File | Periode | Kelompok | ID Dibaca | Terisi | Hari K | Status | Aksi
 *   Aksi: draf -> [Lanjutkan →]; lainnya -> [Lihat] + ⋮ (Unduh Hasil Excel, Unduh File Asli, Batalkan Penerapan)
 */
function createConfig(onCancelApply: (conversion: FingerprintConversion) => void) {
  return defineTableConfig<FingerprintConversion>({
    getRowId: (conversion) => conversion.id,
    emptyMessage: "Belum ada konversi finger print pada periode ini.",
    tableClassName: "min-w-240",
    defaultSorting: [{ id: "created_at", desc: true }],
    columns: col.columns([
      col.accessor("created_at", {
        header: "Diunggah",
        meta: { width: "w-40", nowrap: true },
        cell: ({ row }) => (
          <TwoLine main={formatShortDateTime(row.original.created_at)} sub={row.original.uploaded_by?.name ?? "-"} />
        ),
      }),

      col.accessor("file_name", {
        header: "File",
        enableSorting: false,
        meta: { search: { placeholder: "Cari nama file..." }, minWidth: "min-w-56" },
        cell: ({ row }) => <TwoLine strong main={row.original.file_name} sub={formatFileSize(row.original.file_size)} />,
      }),

      col.accessor((conversion) => formatPeriod(conversion.period), {
        id: "period",
        header: "Periode",
        enableSorting: false,
        meta: { nowrap: true },
      }),

      col.accessor((conversion) => categoryLabel(conversion.employee_category), {
        id: "employee_category",
        header: "Kelompok",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row, getValue }) => <TwoLine main={getValue()} sub={row.original.sub_unit?.name ?? "Semua subunit"} />,
      }),

      col.accessor("machine_id_count", {
        header: "ID Dibaca",
        enableSorting: false,
        meta: { alignRight: true, nowrap: true },
        cell: ({ getValue }) => formatCount(getValue()),
      }),

      col.accessor("employees_filled", {
        header: "Terisi",
        enableSorting: false,
        meta: { alignRight: true, nowrap: true },
        cell: ({ getValue }) => countOrDash(getValue()),
      }),

      col.accessor("k_days", {
        header: "Hari K",
        enableSorting: false,
        meta: { alignRight: true, nowrap: true },
        cell: ({ getValue }) => countOrDash(getValue()),
      }),

      col.accessor((conversion) => conversionStatusOf(conversion).label, {
        id: "status",
        header: "Status",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) => {
          const status = conversionStatusOf(row.original);
          return <Badge variant={status.tone}>{status.label}</Badge>;
        },
      }),

      col.display({
        id: "actions",
        header: "Aksi",
        meta: { nowrap: true },
        cell: ({ row }) => <ConversionActions conversion={row.original} onCancelApply={onCancelApply} />,
      }),
    ]),
  });
}

function ConversionActions({
  conversion,
  onCancelApply,
}: {
  conversion: FingerprintConversion;
  onCancelApply: (conversion: FingerprintConversion) => void;
}) {
  const href = wizardUrl(conversion.id, resumeStepOf(conversion));

  if (conversion.status === "draft") {
    return (
      <Button variant="outline" size="sm" asChild>
        <Link href={href}>
          Lanjutkan
          <ArrowRight />
        </Link>
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="sm" asChild>
        <Link href={href}>
          <Eye />
          Lihat
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Aksi untuk ${conversion.file_name}`}>
            <MoreVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {exportTargetsOf(conversion.employee_category).map((target, _index, targets) => (
            <DropdownMenuItem key={target.label} onSelect={() => downloadResultFile(conversion, target)}>
              <Download />
              {targets.length > 1 ? `Unduh Hasil Excel ${target.label}` : "Unduh Hasil Excel"}
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem
            onSelect={() =>
              downloadWithToast("file asli", () =>
                konversiFingerPrintModule.conversions.downloadOriginal(conversion.id, conversion.file_name),
              )
            }
          >
            <FileDown />
            Unduh File Asli
          </DropdownMenuItem>
          {conversion.status === "applied" && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => onCancelApply(conversion)}>
                <Undo2 />
                Batalkan Penerapan
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

interface ConversionHistoryTableProps {
  conversions: FingerprintConversion[];
  loading: boolean;
  onCancelApply: (conversion: FingerprintConversion) => void;
}

/** Tabel Riwayat Konversi (cari nama file, urut waktu unggah). */
export function ConversionHistoryTable({ conversions, loading, onCancelApply }: ConversionHistoryTableProps) {
  const config = useMemo(() => createConfig(onCancelApply), [onCancelApply]);

  return <DataTable config={config} data={conversions} loading={loading} />;
}
