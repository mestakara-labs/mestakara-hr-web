"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { BellRing, Download, Eye, FileDown, ReceiptText, Send, UserX } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@mestakara/ui/sheet";
import { toast } from "@mestakara/ui/sonner";

import { createDataTableColumnHelper, DataTable, defineTableConfig, employeeColumns } from "@/components/shared/data-table";
import { NumberCard } from "@/components/shared/NumberCard";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { PeriodFilter } from "@/features/karyawan/ui";
import { formatRupiah } from "@/features/skema-upah";
import { useLoad } from "@/hooks/useLoad";
import { ApiError } from "@/lib/http-client";
import { currentPeriod, periodLabel, toPeriodParam, type DataPeriod } from "@/lib/period-rules";

import type { PayslipPreview, PayslipRow, PayslipStatus } from "../domain/self-service";
import { PAYSLIP_STATUS } from "../domain/self-service-rules";
import { layananMandiriModule } from "../layanan-mandiri.factory";

const col = createDataTableColumnHelper<PayslipRow>();
const FIRST_YEAR = 2026;

/** Periode bawaan: bulan lalu (slip bulan berjalan belum terbit sebelum periode dikunci). */
function previousPeriod(): DataPeriod {
  const now = new Date();
  now.setDate(1);
  now.setMonth(now.getMonth() - 1);
  return currentPeriod(now);
}

/** "2 Nov 2026, 10.05" */
const shortDateTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";

/** Rupiah, atau "-" bila angka disembunyikan server (tanpa ability upah.kelola). */
function money(amount: number | null | undefined): string {
  return amount === null || amount === undefined ? "-" : formatRupiah(amount);
}

/**
 * Tab SLIP DI APLIKASI di Daftar Upah (desain v2 "Daftar Upah – Tab Slip di Aplikasi"):
 * status slip karyawan yang terbit ke aplikasi mobile setelah Daftar Upah periode dikunci.
 *
 *   Daftar Upah                                                     [Kirim Ulang Notifikasi / Terbitkan Slip]
 *   [Daftar Upah] [Slip di Aplikasi]                                  (slot `tabs`)
 *   📅 Periode
 *   [Slip Terbit] [Sudah Dibuka] [Diunduh PDF] [Belum Punya Akun]
 *   Slip per Karyawan                                                        [Semua status slip ▾]
 *   tabel 18 kolom (… | Status Slip | Terbit | Dibuka | Diunduh | [👁 Lihat Slip] [🔔])
 *   -> Sheet "Pratinjau Slip" (seperti di aplikasi) + Unduh PDF
 */
export function SlipMobilePage({ tabs }: { tabs?: ReactNode }) {
  const [period, setPeriod] = useState<DataPeriod>(previousPeriod);
  const periodParam = toPeriodParam(period);
  const rows = useLoad(() => layananMandiriModule.repository.listPayslips(periodParam), [periodParam]);
  const summary = useLoad(() => layananMandiriModule.repository.payslipSummary(periodParam), [periodParam]);
  const [selected, setSelected] = useState<PayslipRow | null>(null);
  const [statusFilter, setStatusFilter] = useState<PayslipStatus | "">("");
  const [sending, setSending] = useState(false);

  const notify = useCallback(async (employee?: PayslipRow["employee"]) => {
    setSending(true);
    try {
      const response = await layananMandiriModule.repository.notifyPayslips(periodParam, employee ? [employee.id] : undefined);
      toast.success(employee ? `Notifikasi slip dikirim ulang ke ${employee.name}` : `Notifikasi dikirim ke ${response.data.notified} karyawan`);
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setSending(false);
    }
  }, [periodParam]);

  const config = useMemo(() => createTableConfig({ onPreview: setSelected, onNotify: (row) => notify(row.employee) }), [notify]);

  /** Belum dikunci = slip belum bisa terbit; dikunci tapi 0 slip = terbit otomatis mati, bisa diterbitkan manual. */
  const notPublished = summary.data !== null && (summary.data.locked === false || summary.data.locked_at === null);
  const canPublish = summary.data !== null && summary.data.locked !== false && summary.data.locked_at !== null && summary.data.published === 0;

  async function publish() {
    setSending(true);
    try {
      await layananMandiriModule.repository.publishPayslips(periodParam);
      toast.success("Slip diterbitkan ke aplikasi");
      rows.reload();
      summary.reload();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setSending(false);
    }
  }

  const visibleRows = (rows.data ?? []).filter((row) => !statusFilter || row.status === statusFilter);

  return (
    <>
      <PageHeader
        title="Daftar Upah"
        description="Status slip upah karyawan yang terbit ke aplikasi mobile setelah Daftar Upah periode dikunci. Slip hanya bisa dilihat pemiliknya."
        action={
          canPublish ? (
            <Button onClick={publish} disabled={sending}>
              <Send />
              {sending ? "Menerbitkan..." : "Terbitkan Slip"}
            </Button>
          ) : (
            <Button variant="outline" onClick={() => notify()} disabled={sending || !summary.data || notPublished}>
              <BellRing />
              {sending ? "Mengirim..." : "Kirim Ulang Notifikasi"}
            </Button>
          )
        }
      />
      {tabs}
      <PeriodFilter
        value={period}
        onChange={(next) => {
          setPeriod(next);
          setSelected(null);
        }}
        firstYear={FIRST_YEAR}
        loading={rows.refreshing}
      />

      {notPublished && (
        <Alert variant="warning">
          <AlertDescription>
            Daftar Upah {periodLabel(period)} belum dikunci, jadi slip belum terbit ke aplikasi. Kunci periode di tab Daftar Upah.
          </AlertDescription>
        </Alert>
      )}

      {summary.data && !notPublished && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <NumberCard
            title="Slip Terbit"
            icon={ReceiptText}
            value={summary.data.published}
            note={`periode ${periodLabel(period)}${summary.data.locked_at ? ` · dikunci ${shortDateTime(summary.data.locked_at)}` : ""}`}
          />
          <NumberCard
            title="Sudah Dibuka"
            icon={Eye}
            value={summary.data.opened}
            note={summary.data.published > 0 ? `${Math.round((summary.data.opened / summary.data.published) * 100)}% karyawan` : "-"}
          />
          <NumberCard
            title="Diunduh PDF"
            icon={FileDown}
            value={summary.data.downloaded}
            note={summary.data.published > 0 ? `${Math.round((summary.data.downloaded / summary.data.published) * 100)}% dari slip terbit` : "-"}
          />
          <NumberCard title="Belum Punya Akun" icon={UserX} value={summary.data.no_account} note="slip tidak dapat dibuka" />
        </div>
      )}

      {rows.loading && <PageLoading label="Memuat slip upah..." />}
      {rows.error && <PageError message={rows.error} />}
      {rows.data && !notPublished && (
        <Card>
          <CardHeader className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Slip per Karyawan</CardTitle>
              <CardDescription>
                Slip periode {periodLabel(period)}. Klik Lihat Slip untuk membuka pratinjau; ikon lonceng mengirim ulang notifikasi ke karyawan.
              </CardDescription>
            </div>
            <NativeSelect aria-label="Status slip" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as PayslipStatus | "")} className="w-52">
              <NativeSelectOption value="">Semua status slip</NativeSelectOption>
              {(Object.keys(PAYSLIP_STATUS) as PayslipStatus[]).map((status) => (
                <NativeSelectOption key={status} value={status}>
                  {PAYSLIP_STATUS[status].label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </CardHeader>
          <CardContent>
            <DataTable config={config} data={visibleRows} />
          </CardContent>
        </Card>
      )}

      <PreviewSheet period={periodParam} row={selected} onClose={() => setSelected(null)} />
    </>
  );
}

/** Sheet PRATINJAU SLIP (desain v2 "Sheet/Pratinjau Slip"): slip seperti di aplikasi + Unduh PDF. */
function PreviewSheet({ period, row, onClose }: { period: string; row: PayslipRow | null; onClose: () => void }) {
  return (
    <Sheet open={row !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        {row && <PreviewBody key={`${period}-${row.employee.id}`} period={period} row={row} />}
      </SheetContent>
    </Sheet>
  );
}

function PreviewBody({ period, row }: { period: string; row: PayslipRow }) {
  const preview = useLoad(() => layananMandiriModule.repository.payslipPreview(period, row.employee.id), [period, row.employee.id]);
  const [downloading, setDownloading] = useState(false);

  async function download() {
    setDownloading(true);
    try {
      const fileName = await layananMandiriModule.repository.downloadPayslipPdf(period, row.employee.id, `Slip Upah ${row.employee.name} ${period}.pdf`);
      toast.success("Unduh berhasil", { description: fileName });
    } catch (caught) {
      toast.error("Unduh gagal", { description: caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi." });
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <SheetHeader className="p-0">
        <SheetTitle>Pratinjau Slip · {row.employee.name}</SheetTitle>
        <SheetDescription>{preview.data?.period_label ?? period} · tampilan seperti di aplikasi karyawan</SheetDescription>
      </SheetHeader>
      {preview.loading && <PageLoading label="Memuat slip..." />}
      {preview.error && <PageError message={preview.error} />}
      {preview.data && <PayslipCard preview={preview.data} />}
      <Button variant="outline" onClick={download} disabled={downloading || row.status === "no_account"}>
        <Download />
        {downloading ? "Mengunduh..." : "Unduh PDF"}
      </Button>
    </div>
  );
}

function PayslipCard({ preview }: { preview: PayslipPreview }) {
  const totalDeductions =
    preview.total_deductions ??
    (preview.deductions.some((item) => item.amount === null) ? null : preview.deductions.reduce((sum, item) => sum + (item.amount ?? 0), 0));
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-xl bg-brand p-4 text-fg-on-brand">
        <p className="typo-body-s opacity-80">Upah Diterima · {preview.period_label}</p>
        <p className="typo-h2 tabular-nums">{money(preview.net_pay)}</p>
        {preview.bank?.name && (
          <p className="typo-label-s opacity-80">
            Ditransfer ke {preview.bank.name} {preview.bank.account_masked}
          </p>
        )}
      </div>
      <p className="typo-overline text-fg-tertiary">Pendapatan</p>
      {preview.earnings.map((item) => (
        <div key={item.label} className="flex justify-between gap-2 typo-body-s">
          <span className="text-fg-secondary">{item.label}</span>
          <span className="tabular-nums text-fg-primary">{money(item.amount)}</span>
        </div>
      ))}
      <p className="typo-overline text-fg-tertiary">Potongan</p>
      {preview.deductions.map((item) => (
        <div key={item.label} className="flex justify-between gap-2 typo-body-s">
          <span className="text-fg-secondary">{item.label}</span>
          <span className="tabular-nums text-fg-danger">-{money(item.amount)}</span>
        </div>
      ))}
      <div className="flex justify-between gap-2 border-t border-border pt-2 typo-label-m">
        <span>Jumlah Potongan</span>
        <span className="tabular-nums text-fg-danger">-{money(totalDeductions)}</span>
      </div>
    </div>
  );
}

/**
 * Tabel slip 18 kolom (desain v2 "Tab Slip di Aplikasi – Tabel Lengkap"):
 *   Karyawan* | NIK | No. Registrasi | Status Karyawan | Jabatan | Bidang | Subunit | Objek Penempatan | Regu |
 *   Kelompok Daftar Upah | Upah Diterima | Bank | No. Rekening | Status Slip | Terbit | Dibuka | Diunduh | Aksi
 */
function createTableConfig(handlers: { onPreview: (row: PayslipRow) => void; onNotify: (row: PayslipRow) => void }) {
  const identity = employeeColumns<PayslipRow>({ getEmployee: (row) => row.employee });
  return defineTableConfig<PayslipRow>({
    getRowId: (row) => row.employee.id,
    emptyMessage: "Belum ada slip pada periode ini.",
    tableClassName: "min-w-[160rem]",
    stickyLabel: "Kolom Karyawan",
    columns: [
      ...identity,
      col.accessor((row) => row.payroll_group_name ?? "", {
        id: "payrollGroup",
        header: "Kelompok Daftar Upah",
        meta: { minWidth: "min-w-44" },
        cell: ({ getValue }) => getValue() || "-",
      }),
      col.accessor((row) => row.net_pay ?? -1, {
        id: "net",
        header: "Upah Diterima",
        meta: { nowrap: true, alignRight: true },
        cell: ({ row }) => <span className="tabular-nums text-fg-link">{money(row.original.net_pay)}</span>,
      }),
      col.accessor((row) => row.bank?.name ?? "", {
        id: "bank",
        header: "Bank",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ getValue }) => getValue() || "-",
      }),
      col.accessor((row) => row.bank?.account_masked ?? "", {
        id: "account",
        header: "No. Rekening",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ getValue }) => <span className="tabular-nums">{getValue() || "-"}</span>,
      }),
      col.accessor((row) => PAYSLIP_STATUS[row.status].label, {
        id: "status",
        header: "Status Slip",
        meta: { nowrap: true },
        cell: ({ row }) => <Badge variant={PAYSLIP_STATUS[row.original.status].tone}>{PAYSLIP_STATUS[row.original.status].label}</Badge>,
      }),
      col.accessor((row) => row.published_at ?? "", {
        id: "published",
        header: "Terbit",
        meta: { nowrap: true, cellClassName: "text-fg-secondary" },
        cell: ({ row }) => shortDateTime(row.original.published_at),
      }),
      col.accessor((row) => row.opened_at ?? "", {
        id: "opened",
        header: "Dibuka",
        meta: { nowrap: true, cellClassName: "text-fg-secondary" },
        cell: ({ row }) => shortDateTime(row.original.opened_at),
      }),
      col.accessor((row) => row.downloaded_at ?? "", {
        id: "downloaded",
        header: "Diunduh",
        meta: { nowrap: true, cellClassName: "text-fg-secondary" },
        cell: ({ row }) => shortDateTime(row.original.downloaded_at),
      }),
      col.display({
        id: "actions",
        header: "Aksi",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) =>
          row.original.status === "no_account" ? (
            <span className="typo-body-s text-fg-tertiary">Belum punya akun</span>
          ) : (
            <div className="flex items-center gap-1">
              <Button size="sm" variant="outline" onClick={() => handlers.onPreview(row.original)}>
                <Eye />
                Lihat Slip
              </Button>
              <Button size="icon-sm" variant="ghost" aria-label={`Kirim ulang notifikasi ke ${row.original.employee.name}`} onClick={() => handlers.onNotify(row.original)}>
                <BellRing />
              </Button>
            </div>
          ),
      }),
    ],
  });
}
