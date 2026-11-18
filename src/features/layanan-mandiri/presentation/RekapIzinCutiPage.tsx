"use client";

import { useMemo, useState } from "react";
import { CalendarRange, Clock, Download, FileClock, Hourglass } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";

import { createDataTableColumnHelper, DataTable, defineTableConfig, toFilterOptions } from "@/components/shared/data-table";
import { SelectField } from "@/components/shared/FormFields";
import { NumberCard } from "@/components/shared/NumberCard";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import type { LeaveRecapRow } from "../domain/self-service";
import { layananMandiriModule } from "../layanan-mandiri.factory";

const col = createDataTableColumnHelper<LeaveRecapRow>();
const FIRST_YEAR = 2026;

/**
 * Halaman REKAP IZIN & CUTI (pengganti "Saldo Cuti" di mockup; keputusan 18 Nov 2026):
 * akumulasi izin & cuti per karyawan per tahun. Tidak ada hak / sisa, karena karyawan Casual dibayar per hari kerja.
 *
 *   Tahun [▾]                                                      [Ekspor CSV]
 *   Karyawan | Status | Hari Cuti | Hari Izin | Jam Izin | Menunggu | Rincian per Jenis
 */
export function RekapIzinCutiPage() {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const { data, loading, error } = useLoad(() => layananMandiriModule.repository.leaveRecap(year), [year]);
  const config = useMemo(() => createTableConfig(), []);
  const totals = useMemo(
    () =>
      (data ?? []).reduce(
        (sum, row) => ({
          leave: sum.leave + row.totals.leave_days,
          permit: sum.permit + row.totals.permit_days,
          hours: sum.hours + row.totals.permit_hours,
          pending: sum.pending + row.pending_days,
        }),
        { leave: 0, permit: 0, hours: 0, pending: 0 },
      ),
    [data],
  );

  function exportCsv() {
    if (!data) return;
    const lines = [
      "Nama,Status,Regu,Hari Cuti,Hari Izin,Jam Izin,Menunggu (hari),Rincian",
      ...data.map((row) =>
        [
          row.employee.name,
          row.employee.employment_status,
          row.employee.work_group_name ?? "",
          row.totals.leave_days,
          row.totals.permit_days,
          row.totals.permit_hours,
          row.pending_days,
          row.by_type.map((item) => `${item.name} ${item.days} hari${item.hours ? ` ${item.hours} jam` : ""}`).join("; "),
        ]
          .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
          .join(","),
      ),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `Rekap Izin & Cuti ${year}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <PageHeader
        title="Rekap Izin & Cuti"
        description="Akumulasi izin & cuti yang disetujui per karyawan. Karyawan Casual tidak punya saldo cuti; angka ini dipakai untuk memantau, karena upah dibayar per hari kerja."
        action={
          <Button variant="outline" onClick={exportCsv} disabled={!data || data.length === 0}>
            <Download />
            Ekspor CSV
          </Button>
        }
      />
      <Card>
        <CardContent className="max-w-xs">
          <SelectField
            id="year"
            label="Tahun"
            value={String(year)}
            onChange={(value) => setYear(Number(value) || thisYear)}
            options={Array.from({ length: thisYear - FIRST_YEAR + 1 }, (_, index) => String(thisYear - index))}
            emptyLabel="Pilih tahun"
          />
        </CardContent>
      </Card>

      {data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <NumberCard title="Hari Cuti" icon={CalendarRange} value={totals.leave} note={`disetujui tahun ${year}`} />
          <NumberCard title="Hari Izin" icon={FileClock} value={totals.permit} note="izin harian (sakit, keperluan keluarga, dll.)" />
          <NumberCard title="Jam Izin" icon={Clock} value={totals.hours} note="datang terlambat, pulang cepat, keluar kantor" />
          <NumberCard title="Menunggu" icon={Hourglass} value={totals.pending} note="hari dalam pengajuan yang belum diputuskan" />
        </div>
      )}

      {loading && <PageLoading label="Memuat rekap izin & cuti..." />}
      {error && <PageError message={error} />}
      {data && (
        <Card>
          <CardContent>
            <DataTable config={config} data={data} />
          </CardContent>
        </Card>
      )}
    </>
  );
}

function createTableConfig() {
  return defineTableConfig<LeaveRecapRow>({
    getRowId: (row) => row.employee.id,
    emptyMessage: "Belum ada izin atau cuti pada tahun ini.",
    tableClassName: "min-w-220",
    columns: col.columns([
      col.accessor((row) => `${row.employee.name} ${row.employee.work_group_name ?? ""}`, {
        id: "employee",
        header: "Karyawan",
        meta: { search: { placeholder: "Cari nama..." } },
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-fg-heading">{row.original.employee.name}</p>
            <p className="typo-body-s text-fg-tertiary">{row.original.employee.work_group_name ?? "-"}</p>
          </div>
        ),
      }),
      col.accessor((row) => row.employee.employment_status.replace(/^Karyawan\s+/, ""), {
        id: "status",
        header: "Status",
        meta: { filter: { options: (values) => toFilterOptions([...new Set(values)].sort()) }, nowrap: true },
        cell: ({ getValue }) => (
          <Badge variant={getValue() === "Casual" ? "info" : "neutral"} dot={false}>
            {getValue()}
          </Badge>
        ),
      }),
      col.accessor((row) => row.totals.leave_days, { id: "leave", header: "Hari Cuti", meta: { cellClassName: "tabular-nums" } }),
      col.accessor((row) => row.totals.permit_days, { id: "permit", header: "Hari Izin", meta: { cellClassName: "tabular-nums" } }),
      col.accessor((row) => row.totals.permit_hours, { id: "hours", header: "Jam Izin", meta: { cellClassName: "tabular-nums" } }),
      col.accessor("pending_days", {
        header: "Menunggu",
        meta: { cellClassName: "tabular-nums" },
        cell: ({ getValue }) => (getValue() > 0 ? <span className="text-fg-warning">{getValue()} hari</span> : "-"),
      }),
      col.accessor((row) => row.by_type.map((item) => item.name).join(", "), {
        id: "byType",
        header: "Rincian per Jenis",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.by_type.length === 0
              ? "-"
              : row.original.by_type.map((item) => (
                  <Badge key={item.leave_type_id} variant="neutral" dot={false}>
                    {item.name} {item.hours ? `${item.hours} jam` : `${item.days} hr`}
                  </Badge>
                ))}
          </div>
        ),
      }),
    ]),
  });
}
