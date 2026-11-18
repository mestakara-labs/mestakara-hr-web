"use client";

import { useMemo, useState } from "react";
import { BellRing, Eye, FileDown, ReceiptText, Send, UserX } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { toast } from "@mestakara/ui/sonner";

import { createDataTableColumnHelper, DataTable, defineTableConfig, toFilterOptions } from "@/components/shared/data-table";
import { NumberCard } from "@/components/shared/NumberCard";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { PeriodFilter } from "@/features/karyawan/ui";
import { formatRupiah } from "@/features/skema-upah";
import { useLoad } from "@/hooks/useLoad";
import { formatDateTime } from "@/lib/date";
import { ApiError } from "@/lib/http-client";
import { currentPeriod, periodLabel, toPeriodParam, type DataPeriod } from "@/lib/period-rules";

import type { PayslipPreview, PayslipRow } from "../domain/self-service";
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

/**
 * Halaman SLIP UPAH DI APLIKASI (desain figcraft "Slip Upah Mobile – Status Terbit"):
 * status slip karyawan yang terbit ke aplikasi mobile setelah Daftar Upah periode dikunci.
 *
 *   📅 Periode                                                 [Kirim Ulang Notifikasi]
 *   [Slip Terbit] [Sudah Dibuka] [Diunduh PDF] [Belum Punya Akun]
 *   ┌ Karyawan | Upah Diterima | Rekening | Status | Dibuka ┐  ┌ Pratinjau Slip ┐
 */
export function SlipMobilePage() {
  const [period, setPeriod] = useState<DataPeriod>(previousPeriod);
  const periodParam = toPeriodParam(period);
  const rows = useLoad(() => layananMandiriModule.repository.listPayslips(periodParam), [periodParam]);
  const summary = useLoad(() => layananMandiriModule.repository.payslipSummary(periodParam), [periodParam]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const preview = useLoad(
    () => (selectedId ? layananMandiriModule.repository.payslipPreview(periodParam, selectedId) : Promise.resolve(null)),
    [periodParam, selectedId],
  );
  const config = useMemo(() => createTableConfig((row) => setSelectedId(row.employee.id)), []);

  async function notify() {
    setSending(true);
    try {
      const response = await layananMandiriModule.repository.notifyPayslips(periodParam);
      toast.success(`Notifikasi dikirim ke ${response.data.notified} karyawan`);
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setSending(false);
    }
  }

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

  return (
    <>
      <PageHeader
        title="Slip Upah di Aplikasi"
        description="Status slip upah yang terbit ke aplikasi mobile setelah Daftar Upah periode dikunci. Slip hanya bisa dilihat pemiliknya."
        action={
          canPublish ? (
            <Button onClick={publish} disabled={sending}>
              <Send />
              {sending ? "Menerbitkan..." : "Terbitkan Slip"}
            </Button>
          ) : (
            <Button variant="outline" onClick={notify} disabled={sending || !summary.data || notPublished}>
              <BellRing />
              {sending ? "Mengirim..." : "Kirim Ulang Notifikasi"}
            </Button>
          )
        }
      />
      <PeriodFilter
        value={period}
        onChange={(next) => {
          setPeriod(next);
          setSelectedId(null);
        }}
        firstYear={FIRST_YEAR}
        loading={rows.refreshing}
      />

      {notPublished && (
        <Alert variant="warning">
          <AlertDescription>
            Daftar Upah {periodLabel(period)} belum dikunci, jadi slip belum terbit ke aplikasi. Kunci periode di menu Daftar Upah.
          </AlertDescription>
        </Alert>
      )}

      {summary.data && !notPublished && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <NumberCard
            title="Slip Terbit"
            icon={ReceiptText}
            value={summary.data.published}
            note={`periode ${periodLabel(period)}${summary.data.locked_at ? ` · dikunci ${formatDateTime(summary.data.locked_at)}` : ""}`}
          />
          <NumberCard
            title="Sudah Dibuka"
            icon={Eye}
            value={summary.data.opened}
            note={summary.data.published > 0 ? `${Math.round((summary.data.opened / summary.data.published) * 100)}% karyawan` : "-"}
          />
          <NumberCard title="Diunduh PDF" icon={FileDown} value={summary.data.downloaded} note="dari aplikasi" />
          <NumberCard title="Belum Punya Akun" icon={UserX} value={summary.data.no_account} note="slip tidak dapat dibuka" />
        </div>
      )}

      {rows.loading && <PageLoading label="Memuat slip upah..." />}
      {rows.error && <PageError message={rows.error} />}
      {rows.data && !notPublished && (
        <div className="grid items-start gap-5 xl:grid-cols-[1fr_24rem]">
          <Card>
            <CardContent>
              <DataTable config={config} data={rows.data} />
            </CardContent>
          </Card>
          <Card className="xl:sticky xl:top-4">
            <CardHeader>
              <CardTitle>Pratinjau Slip</CardTitle>
              <CardDescription>
                {preview.data ? `${preview.data.employee.name} · ${preview.data.period_label}` : "Pilih karyawan di tabel."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedId === null ? (
                <p className="py-6 text-center typo-body-s text-fg-tertiary">Klik &quot;Lihat&quot; pada baris untuk melihat slip seperti di aplikasi.</p>
              ) : preview.loading ? (
                <PageLoading label="Memuat slip..." />
              ) : preview.error ? (
                <PageError message={preview.error} />
              ) : (
                preview.data && <PayslipCard preview={preview.data} />
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}

/** Rupiah, atau "-" bila angka disembunyikan server (tanpa ability upah.kelola). */
function money(amount: number | null | undefined): string {
  return amount === null || amount === undefined ? "-" : formatRupiah(amount);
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

function createTableConfig(onPreview: (row: PayslipRow) => void) {
  return defineTableConfig<PayslipRow>({
    getRowId: (row) => row.employee.id,
    emptyMessage: "Belum ada slip pada periode ini.",
    tableClassName: "min-w-180",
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
      col.accessor((row) => row.net_pay ?? -1, {
        id: "net",
        header: "Upah Diterima",
        meta: { nowrap: true, cellClassName: "tabular-nums text-right" },
        cell: ({ row }) => (row.original.net_pay === null ? "-" : formatRupiah(row.original.net_pay)),
      }),
      col.accessor((row) => (row.bank ? `${row.bank.name} ${row.bank.account_masked}` : "-"), {
        id: "bank",
        header: "Rekening",
        enableSorting: false,
        meta: { nowrap: true },
      }),
      col.accessor((row) => PAYSLIP_STATUS[row.status].label, {
        id: "status",
        header: "Status",
        meta: { filter: { options: toFilterOptions(Object.values(PAYSLIP_STATUS).map((item) => item.label)) }, nowrap: true },
        cell: ({ row }) => <Badge variant={PAYSLIP_STATUS[row.original.status].tone}>{PAYSLIP_STATUS[row.original.status].label}</Badge>,
      }),
      col.accessor((row) => row.opened_at ?? "", {
        id: "opened",
        header: "Dibuka",
        meta: { nowrap: true, cellClassName: "text-fg-secondary" },
        cell: ({ getValue }) => (getValue() ? formatDateTime(getValue()) : "-"),
      }),
      col.display({
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status === "no_account" ? null : (
            <Button size="sm" variant="ghost" onClick={() => onPreview(row.original)}>
              <Eye />
              Lihat
            </Button>
          ),
      }),
    ]),
  });
}
