"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";

import { ServerDataTable, type ServerTableQuery } from "@/components/shared/data-table";
import { PageError } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import type { OvertimeRecapFilter, OvertimeRecapQuery } from "../domain/overtime-recap";
import { RECAP_SORT_OPTIONS } from "../domain/overtime-recap-rules";
import { rekapLemburModule } from "../rekap-lembur.factory";
import { toRecapQuery } from "./recap-query";
import { createRecapTableConfig, type RecapFilterOptions } from "./recap-table-config";

interface RecapTableSectionProps {
  filter: OvertimeRecapFilter;
  filterOptions: RecapFilterOptions;
  employeeHref: (employeeId: string) => string;
  /** Query terakhir + jumlah karyawan (untuk Dialog Ekspor di kepala halaman) */
  onQueryChange: (query: OvertimeRecapQuery, total: number) => void;
}

/**
 * REKAP PER KARYAWAN: tabel 18 kolom (dihalamankan server) + baris "Total periode" + pilihan urutan.
 *
 *   Rekap per Karyawan                                              [Urut: Total Biaya tertinggi ▾]
 *   Satu baris per karyawan untuk periode terpilih. Klik Rincian untuk melihat lembur per tanggal.
 *
 * Pilihan "Urut" dan klik judul kolom sama-sama mengubah urutan; yang terakhir diubah yang berlaku.
 */
export function RecapTableSection({ filter, filterOptions, employeeHref, onQueryChange }: RecapTableSectionProps) {
  const [tableQuery, setTableQuery] = useState<ServerTableQuery | null>(null);
  // Urutan dari pilihan "Urut", berlaku sampai judul kolom diklik (urutan tabel berubah dari saat dipilih).
  const [sortOverride, setSortOverride] = useState<{ sort: string; tableSort: string | null } | null>(null);

  const baseQuery = toRecapQuery(filter, tableQuery);
  const overrideActive = sortOverride !== null && sortOverride.tableSort === (tableQuery?.sort ?? null);
  const query: OvertimeRecapQuery = overrideActive ? { ...baseQuery, sort: sortOverride.sort } : baseQuery;
  const queryKey = JSON.stringify(query);
  const page = useLoad(() => (tableQuery ? rekapLemburModule.repository.list(query) : Promise.resolve(null)), [queryKey, tableQuery !== null]);
  const total = page.data?.meta.total ?? 0;
  useEffect(() => {
    onQueryChange(JSON.parse(queryKey) as OvertimeRecapQuery, total);
  }, [queryKey, total, onQueryChange]);

  const totals = page.data?.meta.totals ?? null;
  const config = useMemo(() => createRecapTableConfig(filterOptions, employeeHref, totals, total), [filterOptions, employeeHref, totals, total]);

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Rekap per Karyawan</CardTitle>
          <CardDescription>Satu baris per karyawan untuk periode terpilih. Klik Rincian untuk melihat lembur per tanggal.</CardDescription>
        </div>
        <NativeSelect
          aria-label="Urutan"
          value={RECAP_SORT_OPTIONS.some((option) => option.value === query.sort) ? query.sort : ""}
          onChange={(event) => setSortOverride({ sort: event.target.value, tableSort: tableQuery?.sort ?? null })}
          className="w-64"
        >
          {!RECAP_SORT_OPTIONS.some((option) => option.value === query.sort) && <NativeSelectOption value="">Urut: sesuai judul kolom</NativeSelectOption>}
          {RECAP_SORT_OPTIONS.map((option) => (
            <NativeSelectOption key={option.value} value={option.value}>
              Urut: {option.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {page.error && <PageError message={page.error} />}
        <ServerDataTable config={config} rows={page.data?.items ?? []} rowCount={total} onQueryChange={setTableQuery} loading={page.loading || page.refreshing} />
      </CardContent>
    </Card>
  );
}
