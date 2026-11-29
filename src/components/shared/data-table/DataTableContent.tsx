"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";
import { cn } from "cn";

import { ColumnHeader } from "./ColumnHeader";
import { SELECT_COLUMN_ID } from "./columnPresets";
import { useDataTableContext } from "./DataTableContext";
import type { DataTableColumnMeta } from "./dataTableFeatures";
import { DataTableSearchRow } from "./DataTableSearchRow";
import { SelectPageCheckbox } from "./RowSelectionCheckbox";
import { ScrollHint } from "./ScrollHint";
import { TableBusyOverlay } from "./TableBusyOverlay";
import { stickyCellClass, stickyHeadClass } from "./sticky";
import { frozenCellClass, frozenHeadClass, frozenStyle, useFrozenColumns } from "./useFrozenColumns";

/** Lebar minimum kolom ber-kotak cari yang tidak mengatur lebarnya sendiri, supaya kotak cari tidak terjepit. */
const SEARCH_MIN_WIDTH = "min-w-44";

/** Kelas lebar judul kolom: lebar yang diatur kolom, atau lebar minimum bila kolom punya kotak cari. */
function widthClass(meta: DataTableColumnMeta | undefined): string | undefined {
  return cn(meta?.width, meta?.minWidth ?? (meta?.search && !meta.width ? SEARCH_MIN_WIDTH : undefined)) || undefined;
}

/**
 * Kotak tabel:
 *
 *   ┌──────────────────────────────────────────────┐
 *   │ No  Kode ↕       Nama Jabatan ↕   Level ↕ ⏷   │  baris judul (urut + filter)
 *   │     [cari...]    [cari...]                   │  baris kotak cari
 *   ├──────────────────────────────────────────────┤
 *   │ 1   JAB-001      Manager          BRM-1      │  isi
 *   └──────────────────────────────────────────────┘
 *
 * Tabel yang lebar digulir ke samping di dalam kotak ini, bukan seluruh halaman.
 * Kolom nama (TableConfig.freezeColumn, bawaan kolom "employee"/"name") dan kolom di depannya DIBEKUKAN, atau
 * kolom dengan `meta.sticky`, tetap terlihat saat digeser; di bawah tabel muncul keterangan
 * "Geser ke samping untuk melihat N kolom" (ScrollHint) bila tabelnya lebih lebar dari layar.
 */
export function DataTableContent({ loading = false }: { loading?: boolean }) {
  const { table, state, labelOf, showFilter, emptyMessage, tableClassName, stickyLabel, footerRow, freezeColumn } = useDataTableContext();
  const frameRef = useRef<HTMLDivElement>(null);
  const frameWidth = useElementWidth(frameRef);
  const rows = table.getRowModel().rows;
  const columnCount = table.getAllLeafColumns().length;
  const filteredColumnIds = state.columnFilters.map((filter) => filter.id);
  const { frozen, frozenIds, headRef } = useFrozenColumns(
    table.getAllLeafColumns().map((column) => column.id),
    freezeColumn,
  );
  // Keterangan di bawah tabel, mis. "Kolom Karyawan tetap terlihat." (kolom centang/No tidak disebut).
  const frozenNames = frozenIds.filter((id) => id !== SELECT_COLUMN_ID && id !== "rowNumber").map(labelOf);
  const hintLabel = stickyLabel ?? (frozenNames.length ? `Kolom ${frozenNames.join(" dan ")}` : undefined);

  return (
    <div ref={frameRef} className="flex flex-col gap-2">
      <div className="relative overflow-hidden rounded-lg border border-border" aria-busy={loading}>
        <Table striped className={tableClassName}>
        <TableHeader>
          {/* Baris judul kolom */}
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const column = header.column;
                const meta = column.columnDef.meta as DataTableColumnMeta | undefined;

                // Kolom kotak centang: judulnya kotak "pilih semua di halaman ini".
                const headClass = cn(
                  widthClass(meta),
                  meta?.sticky && stickyHeadClass(meta.sticky.left, meta.sticky),
                  frozenHeadClass(frozen[column.id]),
                );
                const headProps = { ref: headRef(column.id), className: headClass, style: frozenStyle(frozen[column.id]) };

                if (column.id === SELECT_COLUMN_ID) {
                  return (
                    <TableHead key={header.id} {...headProps}>
                      <SelectPageCheckbox />
                    </TableHead>
                  );
                }

                return (
                  <TableHead key={header.id} {...headProps}>
                    <ColumnHeader
                      label={labelOf(column.id)}
                      alignRight={meta?.alignRight}
                      canSort={column.getCanSort()}
                      sortDirection={column.getIsSorted()}
                      onSortClick={() => {
                        // Urutan klik: naik → turun → tidak diurutkan
                        const direction = column.getIsSorted();
                        if (direction === false) column.toggleSorting(false, false);
                        else if (direction === "asc") column.toggleSorting(true, false);
                        else column.clearSorting();
                      }}
                      onFilterClick={meta?.filter ? () => showFilter(column.id) : undefined}
                      isFiltered={filteredColumnIds.includes(column.id)}
                    />
                  </TableHead>
                );
              })}
            </TableRow>
          ))}

          {/* Kotak cari di bawah judul kolom */}
          <DataTableSearchRow frozen={frozen} />
        </TableHeader>

        <TableBody>
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={columnCount} className="p-0">
                {/* Pesan ditempel ke area yang terlihat (bukan tengah seluruh tabel yang bisa digeser), supaya tidak terpotong. */}
                <div className="sticky left-0 py-10 text-center text-fg-tertiary" style={{ width: frameWidth || undefined }}>
                  {emptyMessage}
                </div>
              </TableCell>
            </TableRow>
          )}

          {rows.map((row) => (
            <TableRow key={row.id}>
              {row.getAllCells().map((cell) => {
                const meta = cell.column.columnDef.meta as DataTableColumnMeta | undefined;

                return (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      meta?.nowrap ? "whitespace-nowrap" : "whitespace-normal",
                      meta?.alignRight && "text-right",
                      meta?.cellClassName,
                      meta?.sticky && stickyCellClass(meta.sticky.left, meta.sticky),
                      frozenCellClass(frozen[cell.column.id]),
                    )}
                    style={frozenStyle(frozen[cell.column.id])}
                  >
                    <table.FlexRender cell={cell} />
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>

        {/* Baris total (mis. "Total periode"), bila konfigurasi tabel mengisinya */}
        {footerRow && rows.length > 0 && (
          <TableFooter>
            <TableRow>
              {table.getAllLeafColumns().map((column) => {
                const meta = column.columnDef.meta as DataTableColumnMeta | undefined;
                return (
                  <TableCell
                    key={column.id}
                    className={cn(
                      "whitespace-nowrap typo-label-m text-fg-link",
                      meta?.alignRight && "text-right",
                      meta?.sticky && stickyCellClass(meta.sticky.left, meta.sticky),
                      frozenCellClass(frozen[column.id]),
                    )}
                    style={frozenStyle(frozen[column.id])}
                  >
                    {footerRow[column.id] ?? null}
                  </TableCell>
                );
              })}
            </TableRow>
          </TableFooter>
        )}
      </Table>
        <TableBusyOverlay show={loading} />
      </div>
      <ScrollHint containerRef={frameRef} columnCount={columnCount} stickyLabel={hintLabel} />
    </div>
  );
}

/** Lebar elemen (px), diperbarui saat ukurannya berubah. 0 sebelum terukur. */
function useElementWidth(ref: RefObject<HTMLDivElement | null>): number {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}
