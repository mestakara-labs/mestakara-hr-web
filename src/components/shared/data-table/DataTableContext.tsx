"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useTable, type ColumnFiltersState, type ReactTable, type RowData } from "@tanstack/react-table";

import {
  dataTableFeatures,
  isFilterActive,
  type ColumnFilterValue,
  type DataTableColumnMeta,
  type DataTableFeatures,
} from "./dataTableFeatures";
import type { TableConfig } from "./tableConfig";
import { useDataTableState, type DataTableState } from "./useDataTableState";

// `any` = tabel bertipe data apa pun.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyTable = ReactTable<DataTableFeatures, any>;

/** Kolom yang sedang dibuka dialog filternya. */
export interface OpenFilter {
  columnId: string;
  label: string;
  options: { value: string; label: string }[];
}

/**
 * Pilihan baris (kotak centang). Dipegang oleh halaman yang memakai tabel, supaya
 * halaman itu tahu baris mana saja yang dipilih, mis. untuk "Ubah Atasan (4 dipilih)".
 */
export interface RowSelection {
  /** Id baris yang sedang dipilih (lihat `getRowId` di konfigurasi tabel) */
  selectedIds: string[];
  onChange: (selectedIds: string[]) => void;
  /** Baris mana yang BOLEH dipilih. Kosongkan = semua baris boleh dipilih. */
  canSelect?: (rowId: string) => boolean;
}

/**
 * Keadaan tabel yang dikirim ke SERVER (mode server, lihat ServerDataTable):
 *   { page: 2, per_page: 10, sort: "-date", filters: { employee: { search: "siti" }, subUnit: { values: ["Gunung Mas"] } } }
 * `filters` memakai id kolom; halaman fitur yang menerjemahkannya ke parameter API.
 */
export interface ServerTableQuery {
  /** Halaman, mulai dari 1 */
  page: number;
  per_page: number;
  /** Id kolom yang diurutkan, diawali "-" bila turun; null = urutan bawaan server */
  sort: string | null;
  filters: Record<string, ColumnFilterValue>;
}

/** Pengaturan mode server: data satu halaman saja, cari/saring/urut/halaman dikerjakan server. */
export interface ServerTableMode {
  /** Jumlah SEMUA baris yang cocok (dari `meta.total` server) */
  rowCount: number;
  /** Dipanggil setiap kali cari, saringan, urutan, atau halaman berubah. Kirim fungsi yang stabil, mis. setState. */
  onQueryChange: (query: ServerTableQuery) => void;
}

/** Ubah keadaan tabel TanStack menjadi ServerTableQuery. */
function toServerQuery(state: DataTableState): ServerTableQuery {
  const sort = state.sorting[0];
  return {
    page: state.pagination.pageIndex + 1,
    per_page: state.pagination.pageSize,
    sort: sort ? `${sort.desc ? "-" : ""}${sort.id}` : null,
    filters: Object.fromEntries(state.columnFilters.map((filter) => [filter.id, filter.value as ColumnFilterValue])),
  };
}

/** Semua yang dibutuhkan bagian-bagian tabel (judul, kotak cari, chip, halaman). */
interface DataTableContextValue {
  table: AnyTable;
  state: DataTableState;
  /** null = tabel tanpa kotak centang */
  selection: RowSelection | null;
  emptyMessage: string;
  tableClassName: string;
  /** Keterangan kolom tetap untuk ScrollHint, mis. "Kolom Karyawan"; null = tidak disebut */
  stickyLabel: string | null;
  /** Baris total per id kolom; null = tanpa baris total */
  footerRow: Record<string, ReactNode> | null;
  /** Id kolom terakhir yang dibekukan (lihat TableConfig.freezeColumn); null = tidak ada */
  freezeColumn: string | null;
  /** Jumlah baris setelah disaring (untuk info "Menampilkan 1–10 dari 37") */
  totalRows: number;
  /** Judul sebuah kolom, dari `meta.label` atau `header` */
  labelOf: (columnId: string) => string;
  /** Filter yang sedang berlaku untuk sebuah kolom */
  filterValueOf: (columnId: string) => ColumnFilterValue | undefined;
  /** Isi kotak cari satu kolom ("" = hapus pencarian kolom itu) */
  setColumnSearch: (columnId: string, keyword: string) => void;
  /** Isi daftar centang satu kolom (undefined = hapus centangnya) */
  setColumnValues: (columnId: string, values: string[] | undefined) => void;
  /** Dialog filter yang sedang terbuka; null = tidak ada */
  openFilter: OpenFilter | null;
  showFilter: (columnId: string) => void;
  closeFilter: () => void;
}

const DataTableContext = createContext<DataTableContextValue | null>(null);

/** Baca data tabel. Hanya bisa dipakai di dalam <DataTable>. */
export function useDataTableContext(): DataTableContextValue {
  const context = useContext(DataTableContext);
  if (!context) throw new Error("Komponen ini harus berada di dalam <DataTable>.");
  return context;
}

interface DataTableProviderProps<TRow extends RowData> {
  config: TableConfig<TRow>;
  data: TRow[];
  selection?: RowSelection;
  onColumnFiltersChange?: (filters: ColumnFiltersState) => void;
  /** Isi untuk MODE SERVER: `data` = satu halaman saja (lihat ServerDataTable) */
  server?: ServerTableMode;
  children: ReactNode;
}

/**
 * Menyiapkan tabel TanStack lalu membagikannya ke semua bagian tabel lewat context.
 * Mode CLIENT (bawaan): semua data sudah ada di browser, jadi cari, filter, urut, dan halaman diproses di browser.
 * Mode SERVER (`server` diisi): `data` hanya satu halaman; perubahan cari/filter/urut/halaman dikirim lewat
 * `server.onQueryChange`, dan jumlah baris diambil dari `server.rowCount`.
 */
export function DataTableProvider<TRow extends RowData>({
  config,
  data,
  selection,
  onColumnFiltersChange,
  server,
  children,
}: DataTableProviderProps<TRow>) {
  const state = useDataTableState(config.defaultSorting, config.defaultColumnFilters);

  // Kabari halaman setiap kali filter kolom berubah (mis. supaya Ekspor Excel ikut filter tabel).
  useEffect(() => {
    onColumnFiltersChange?.(state.columnFilters);
  }, [state.columnFilters, onColumnFiltersChange]);

  const table = useTable({
    features: dataTableFeatures,
    columns: config.columns,
    data,
    getRowId: config.getRowId,
    // Semua kolom memakai cara saring yang sama (lihat filterFn_column).
    defaultColumn: { filterFn: "column" },
    state: {
      sorting: state.sorting,
      columnFilters: state.columnFilters,
      pagination: state.pagination,
    },
    onSortingChange: state.setSorting,
    onColumnFiltersChange: state.setColumnFilters,
    onPaginationChange: state.setPagination,
    // Kembali ke halaman 1 sudah diurus useDataTableState.
    autoResetPageIndex: false,
    // Mode server: data sudah disaring, diurutkan, dan dipotong per halaman oleh server.
    manualFiltering: server !== undefined,
    manualSorting: server !== undefined,
    manualPagination: server !== undefined,
    rowCount: server?.rowCount,
  });

  // Mode server: kirim keadaan tabel ke halaman setiap kali berubah (halaman lalu memuat data baru).
  const serverQueryKey = JSON.stringify(toServerQuery(state));
  const onQueryChange = server?.onQueryChange;
  useEffect(() => {
    onQueryChange?.(JSON.parse(serverQueryKey) as ServerTableQuery);
  }, [serverQueryKey, onQueryChange]);

  // Kabari halaman baris yang lolos saringan (mis. peta Lokasi Absen ikut saringan tabel).
  const filteredRows = table.getFilteredRowModel().rows;
  const onFilteredRowsChange = config.onFilteredRowsChange;
  useEffect(() => {
    onFilteredRowsChange?.(filteredRows.map((row) => row.original));
  }, [filteredRows, onFilteredRowsChange]);

  // Id kolom yang dialog filternya terbuka; null = tidak ada.
  const [openFilterColumnId, setOpenFilterColumnId] = useState<string | null>(null);

  function metaOf(columnId: string): DataTableColumnMeta | undefined {
    return table.getColumn(columnId)?.columnDef.meta as DataTableColumnMeta | undefined;
  }

  function labelOf(columnId: string): string {
    const header = table.getColumn(columnId)?.columnDef.header;
    return metaOf(columnId)?.label ?? (typeof header === "string" ? header : columnId);
  }

  function filterValueOf(columnId: string): ColumnFilterValue | undefined {
    return state.columnFilters.find((filter) => filter.id === columnId)?.value as
      | ColumnFilterValue
      | undefined;
  }

  /**
   * Ubah SATU bagian filter sebuah kolom (teks cari ATAU centang) tanpa
   * menyentuh bagian lain. Kalau kolom itu tidak lagi menyaring apa pun,
   * filternya dibuang (chip-nya ikut hilang).
   */
  function updateColumnFilter(columnId: string, change: ColumnFilterValue) {
    state.setColumnFilters((previous) => {
      const otherFilters = previous.filter((filter) => filter.id !== columnId);
      const nextValue = { ...filterValueOf(columnId), ...change };

      return isFilterActive(nextValue) ? [...otherFilters, { id: columnId, value: nextValue }] : otherFilters;
    });
  }

  /** Pilihan filter sebuah kolom: daftar tetap, atau dihitung dari semua nilai kolom itu di data. */
  function filterOptionsOf(columnId: string) {
    const options = metaOf(columnId)?.filter?.options;
    if (typeof options !== "function") return options;

    const values = table.getCoreRowModel().rows.flatMap((row) => {
      const value = row.getValue(columnId);
      return Array.isArray(value) ? value.map(String) : [String(value ?? "")];
    });
    return options([...new Set(values)]);
  }

  const openFilterOptions = openFilterColumnId ? filterOptionsOf(openFilterColumnId) : undefined;

  const value: DataTableContextValue = {
    table: table as AnyTable,
    state,
    selection: selection ?? null,
    emptyMessage: config.emptyMessage ?? "Tidak ada data yang cocok dengan pencarian atau filter.",
    tableClassName: config.tableClassName ?? "",
    stickyLabel: config.stickyLabel ?? null,
    footerRow: config.footerRow ?? null,
    freezeColumn: resolveFreezeColumn(config),
    totalRows: server ? server.rowCount : table.getFilteredRowModel().rows.length,
    labelOf,
    filterValueOf,
    setColumnSearch: (columnId, keyword) => updateColumnFilter(columnId, { search: keyword.trim() || undefined }),
    setColumnValues: (columnId, values) =>
      updateColumnFilter(columnId, { values: values?.length ? values : undefined }),
    openFilter:
      openFilterColumnId && openFilterOptions
        ? { columnId: openFilterColumnId, label: labelOf(openFilterColumnId), options: openFilterOptions }
        : null,
    showFilter: setOpenFilterColumnId,
    closeFilter: () => setOpenFilterColumnId(null),
  };

  return <DataTableContext.Provider value={value}>{children}</DataTableContext.Provider>;
}

/** Kolom nama yang dibekukan: pilihan tabel, atau kolom pertama ber-id "employee"/"name". */
function resolveFreezeColumn<TRow extends RowData>(config: TableConfig<TRow>): string | null {
  if (config.freezeColumn === false) return null;
  // Tabel lama yang mengatur meta.sticky sendiri tetap memakai aturannya.
  if (config.columns.some((column) => (column.meta as DataTableColumnMeta | undefined)?.sticky)) return null;
  if (config.freezeColumn) return config.freezeColumn;
  const ids = config.columns.map((column) => column.id ?? ("accessorKey" in column ? String(column.accessorKey) : ""));
  return ids.find((id) => id === "employee" || id === "name") ?? null;
}
