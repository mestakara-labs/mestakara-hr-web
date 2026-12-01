"use client";

import { useState } from "react";
import { Download, Smartphone } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@mestakara/ui/dialog";
import { toast } from "@mestakara/ui/sonner";
import { cn } from "cn";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { layananMandiriModule } from "@/features/layanan-mandiri";
import { useLoad } from "@/hooks/useLoad";
import { ApiError } from "@/lib/http-client";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import type { PayrollHistoryEmployee, PayrollLine, PayrollPeriodDetail } from "../../domain/payroll-history";
import { daftarUpahModule } from "../../daftar-upah.factory";
import { capitalize, monthName, rupiah } from "./payroll-format";

interface PayrollPeriodDialogProps {
  employee: PayrollHistoryEmployee;
  /** "YYYY-MM"; null = tertutup */
  period: string | null;
  onClose: () => void;
}

const shortDateTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : null;
const shortDate = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : null);

/**
 * POP UP RINCIAN UPAH per periode (desain v2 "Pop Up/Rincian Upah per Periode"):
 *
 *   Rincian Upah · Oktober 2026                                                             ×
 *   Siti Nurhaliza · 2023-0088 · Barista · periode dikunci 1 Nov 2026
 *   ┌ Jenis Upah · Absen · Kelompok · Rekening ┐
 *   PENDAPATAN  Gaji Upah (24 hari × Rp95.000) … Jumlah Upah & Tunjangan
 *   POTONGAN    BPJS TK/KES −Rp95.000 …
 *   ███ Upah Diterima  Rp3.005.000 ███
 *   📱 Slip terbit di aplikasi … · dibuka karyawan …
 *   [⤓ Unduh PDF]                                                                     [Tutup]
 */
export function PayrollPeriodDialog({ employee, period, onClose }: PayrollPeriodDialogProps) {
  return (
    <Dialog open={period !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        {period && <DialogBody key={period} employee={employee} period={period} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function DialogBody({ employee, period, onClose }: { employee: PayrollHistoryEmployee; period: string; onClose: () => void }) {
  const { data, loading, error } = useLoad(() => daftarUpahModule.historyRepository.period(employee.id, period), [employee.id, period]);
  const [downloading, setDownloading] = useState(false);

  async function downloadPdf() {
    setDownloading(true);
    try {
      const fileName = await layananMandiriModule.repository.downloadPayslipPdf(period, employee.id, `Slip Upah ${employee.name} ${period}.pdf`);
      toast.success("Unduh berhasil", { description: fileName });
    } catch (caught) {
      toast.error("Unduh gagal", { description: caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi." });
    } finally {
      setDownloading(false);
    }
  }

  const subtitle = [
    employee.name,
    employee.registration_number,
    formatOptionalPositionTitle(employee.position_title, employee.position_description),
    data ? (data.status === "locked" ? `periode dikunci${data.locked_at ? ` ${shortDate(data.locked_at)}` : ""}` : "periode berjalan (draf)") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <DialogHeader>
        <DialogTitle>Rincian Upah · {monthName(period)}</DialogTitle>
        <DialogDescription>{subtitle}</DialogDescription>
      </DialogHeader>

      {loading && <PageLoading label="Memuat rincian upah..." />}
      {error && <PageError message={error} />}
      {!loading && !error && !data && <p className="py-6 text-center typo-body-s text-fg-tertiary">Karyawan tidak ada di Daftar Upah periode ini.</p>}
      {data && <DetailBody data={data} employee={employee} />}

      <DialogFooter className="gap-2 sm:justify-between">
        <Button variant="outline" onClick={downloadPdf} disabled={downloading || !data?.payslip}>
          <Download />
          {downloading ? "Mengunduh..." : "Unduh PDF"}
        </Button>
        <Button variant="outline" onClick={onClose}>
          Tutup
        </Button>
      </DialogFooter>
    </>
  );
}

function DetailBody({ data, employee }: { data: PayrollPeriodDetail; employee: PayrollHistoryEmployee }) {
  const info = data.wage_info;
  const wage = [
    capitalize(info.wage_type),
    info.base_salary != null ? `Gaji Pokok ${rupiah(info.base_salary)}` : null,
    `HKE ${info.work_days}`,
    info.daily_rate != null ? `${rupiah(info.daily_rate)}/hari` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const attendance = `${info.present_days} K${info.active_days != null && info.calendar_days != null ? ` · aktif ${info.active_days} dari ${info.calendar_days} hari` : ""}`;
  const group = [data.payroll_group_name ?? employee.payroll_group_name, data.cost_center_code ?? employee.cost_center_code ? `Cost Center ${data.cost_center_code ?? employee.cost_center_code}` : null]
    .filter(Boolean)
    .join(" · ");
  const bank = data.bank ?? employee.bank;
  const account = bank?.name ? `${bank.name} ${bank.account_masked ?? ""}${bank.account_holder ? ` a.n. ${bank.account_holder}` : ""}` : null;
  const slip = data.payslip;

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-2 rounded-xl bg-subtle p-4 typo-body-s">
        <dt className="text-fg-tertiary">Jenis Upah</dt>
        <dd className="text-fg-primary">{wage}</dd>
        <dt className="text-fg-tertiary">Absen</dt>
        <dd className="text-fg-primary">{attendance}</dd>
        <dt className="text-fg-tertiary">Kelompok</dt>
        <dd className="text-fg-primary">{group || "-"}</dd>
        <dt className="text-fg-tertiary">Rekening</dt>
        <dd className="text-fg-primary">{account ?? "-"}</dd>
      </dl>

      {data.warnings.length > 0 && (
        <ul className="rounded-lg bg-warning-subtle p-3 typo-body-s text-fg-warning">
          {data.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}

      <Lines title="Pendapatan" tone="earning" lines={data.earnings} total={{ label: "Jumlah Upah & Tunjangan", amount: data.gross_pay }} />
      <Lines title="Potongan" tone="deduction" lines={data.deductions} />

      <div className="flex items-center justify-between gap-3 rounded-xl bg-sidebar px-4 py-3 text-sidebar-fg">
        <span className="typo-label-m">Upah Diterima{data.status === "draft" ? " (estimasi)" : ""}</span>
        <span className="typo-h3 tabular-nums">{rupiah(data.net_pay)}</span>
      </div>

      <p className="flex items-center gap-2 typo-body-s text-fg-tertiary">
        <Smartphone className="size-4 shrink-0" />
        {slip?.published_at
          ? `Slip terbit di aplikasi ${shortDateTime(slip.published_at)}${slip.opened_at ? ` · dibuka karyawan ${shortDateTime(slip.opened_at)}` : " · belum dibuka karyawan"}.`
          : data.status === "draft"
            ? "Slip terbit di aplikasi setelah Daftar Upah periode ini dikunci."
            : "Slip belum terbit di aplikasi."}
      </p>
    </div>
  );
}

function Lines({ title, tone, lines, total }: { title: string; tone: "earning" | "deduction"; lines: PayrollLine[]; total?: { label: string; amount: number | null } }) {
  return (
    <section className="flex flex-col">
      <p className={cn("typo-overline", tone === "earning" ? "text-fg-success" : "text-fg-danger")}>{title}</p>
      <ul className="divide-y divide-border">
        {lines.length === 0 && <li className="py-2 typo-body-s text-fg-tertiary">{tone === "deduction" ? "Tidak ada potongan." : "Belum ada pendapatan."}</li>}
        {lines.map((line) => (
          <li key={line.label} className="flex items-center justify-between gap-3 py-2">
            <span>
              <span className="block typo-body-m text-fg-primary">{line.label}</span>
              {line.note && <span className="block typo-body-s text-fg-tertiary">{line.note}</span>}
            </span>
            <span className={cn("shrink-0 typo-label-m tabular-nums", tone === "deduction" && line.amount ? "text-fg-danger" : "text-fg-heading")}>
              {tone === "deduction" && line.amount ? `−${rupiah(line.amount)}` : rupiah(line.amount)}
            </span>
          </li>
        ))}
        {total && (
          <li className="flex items-center justify-between gap-3 py-2">
            <span className="typo-body-m text-fg-primary">{total.label}</span>
            <span className="shrink-0 typo-label-m tabular-nums text-fg-link">{rupiah(total.amount)}</span>
          </li>
        )}
      </ul>
    </section>
  );
}
