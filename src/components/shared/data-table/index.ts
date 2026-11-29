/**
 * Tabel data (urut, cari, filter, halaman) berbasis TanStack Table v9.
 * Diadaptasi dari proyek ptpn1-agrowth-fe, disesuaikan dengan tema @mestakara/ui.
 *
 * Cara pakai di sebuah fitur:
 *   1. Tulis kolom-kolomnya dengan `createDataTableColumnHelper` + `defineTableConfig`
 *   2. Tampilkan dengan <DataTable config={...} data={...} />
 *
 * Contoh lengkap: src/features/bidang/presentation/BidangTable.tsx
 */
export { DataTable } from "./DataTable";
export { actionsColumn, jobGradeColumn, rowNumberColumn, selectColumn, toFilterOptions } from "./columnPresets";
export { EMPLOYEE_COLUMN_IDS, EmployeeNameCell, employeeColumns, type EmployeeColumnId } from "./employeeColumns";
export { ScrollHint } from "./ScrollHint";
export { TableBusyOverlay } from "./TableBusyOverlay";
export { stickyCellClass, stickyHeadClass, type StickyColumn } from "./sticky";
export { useFrozenTable } from "./useFrozenColumns";
export type { RowSelection, ServerTableQuery } from "./DataTableContext";
export { ServerDataTable } from "./ServerDataTable";
export {
  createDataTableColumnHelper,
  type ColumnFilterValue,
  type DataTableColumnDef,
  type DataTableColumnMeta,
  type FilterOption,
} from "./dataTableFeatures";
export { defineTableConfig, type TableConfig } from "./tableConfig";
