"use client";

import type { RowData } from "@tanstack/react-table";

import { ColumnFilterDialog } from "./ColumnFilterDialog";
import { DataTableContent } from "./DataTableContent";
import { DataTableProvider, type RowSelection, type ServerTableQuery } from "./DataTableContext";
import { DataTablePagination } from "./DataTablePagination";
import { DataTableToolbar } from "./DataTableToolbar";
import type { TableConfig } from "./tableConfig";

interface ServerDataTableProps<TRow extends RowData> {
  /** Kolom + pilihan tabel, sama dengan DataTable. Pilihan saringan (`meta.filter.options`) harus DAFTAR TETAP. */
  config: TableConfig<TRow>;
  /** Baris HALAMAN INI saja, dari server */
  rows: TRow[];
  /** Jumlah SEMUA baris yang cocok (meta.total dari server) */
  rowCount: number;
  /**
   * Dipanggil setiap kali cari / saringan / urutan / halaman berubah (juga sekali saat pertama tampil).
   * Halaman lalu memuat data baru dengan query itu. Kirim fungsi yang stabil, mis. setState.
   */
  onQueryChange: (query: ServerTableQuery) => void;
  /** true selama halaman baru sedang dimuat: badan tabel diburamkan + tanda "Memuat data..." (TableBusyOverlay) */
  loading?: boolean;
  /** Isi kalau baris bisa dipilih (tambahkan juga `selectColumn()`). Pilihan tetap tersimpan saat pindah halaman. */
  selection?: RowSelection;
}

/**
 * TABEL YANG DIHALAMANKAN SERVER: tampilannya sama persis dengan DataTable (cari & saringan di judul kolom, urut,
 * kolom tetap, kotak centang, halaman), tetapi data yang dipegang browser hanya SATU HALAMAN.
 *
 *   user mengetik "siti" / mencentang subunit / pindah ke halaman 2
 *     -> onQueryChange({ page: 2, per_page: 10, sort: "-date", filters: { employee: { search: "siti" } } })
 *     -> halaman memanggil API, mis. GET /attendance-records?search=siti&page=2&per_page=10
 *     -> rows + rowCount baru dikirim kembali ke tabel ini
 *
 * Dipakai untuk data yang terlalu banyak untuk diambil sekaligus (ribuan baris), mis. Rekap Daftar Hadir.
 * Untuk data ratusan baris, cukup pakai DataTable biasa.
 *
 * @example
 * const [query, setQuery] = useState<ServerTableQuery | null>(null);
 * const page = useLoad(() => (query ? repository.list(toParams(query)) : Promise.resolve(null)), [JSON.stringify(query)]);
 * <ServerDataTable config={config} rows={page.data?.items ?? []} rowCount={page.data?.meta.total ?? 0}
 *   onQueryChange={setQuery} loading={page.refreshing || page.loading} />
 */
export function ServerDataTable<TRow extends RowData>({
  config,
  rows,
  rowCount,
  onQueryChange,
  loading = false,
  selection,
}: ServerDataTableProps<TRow>) {
  return (
    <DataTableProvider config={config} data={rows} selection={selection} server={{ rowCount, onQueryChange }}>
      <div className="flex flex-col gap-3">
        <DataTableToolbar />
        <DataTableContent loading={loading} />
        <DataTablePagination />
        <ColumnFilterDialog />
      </div>
    </DataTableProvider>
  );
}
