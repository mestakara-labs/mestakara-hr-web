"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Flag, Lock } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@mestakara/ui/tabs";

import { FieldNote } from "@/components/shared/FieldNote";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError } from "@/components/shared/PageState";
import { ABILITY } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { daftarUpahModule } from "@/features/daftar-upah";
import { PeriodFilter } from "@/features/karyawan/ui";
import { useUnreviewedFlaggedCount } from "@/features/absen-bertanda/ui";
import { useLoad } from "@/hooks/useLoad";

import { unggahAbsensiModule } from "../unggah-absensi.factory";
import {
  categoriesForPage,
  findCategoryBySlug,
  findImportByTab,
  type AttendanceImportConfig,
} from "../domain/attendance-rules";
import { payrollRowsOf } from "../domain/attendance-summary";
import { currentPeriod, periodLabel, toPeriodParam, type DataPeriod } from "@/lib/period-rules";
import { FIRST_WAGE_YEAR } from "@/features/skema-upah";
import type { AttendanceImportSection, AttendanceImportStatus, EmployeeCategory } from "../domain/attendance";

import { AttendanceImportDialog } from "./AttendanceImportDialog";
import { DaftarHadirTab } from "./DaftarHadirTab";
import { ImportHistorySheet } from "./ImportHistorySheet";
import { ImportSectionCard } from "./ImportSectionCard";
import { LemburTab } from "./LemburTab";

/** Isi halaman: Unggah Absensi (daftar hadir saja) atau Unggah Lembur (Lembur Reguler & Lembur DW). Desain v2 Bagian J. */
export type UnggahMode = "attendance" | "overtime";

const MODE_TEXT: Record<UnggahMode, { title: string; description: string }> = {
  attendance: {
    title: "Unggah Absensi",
    description: "Daftar hadir karyawan Casual dan Daily Worker per periode, dari file Excel dan aplikasi mobile. Dasar perhitungan Daftar Upah.",
  },
  overtime: {
    title: "Unggah Lembur",
    description:
      "Lembur reguler karyawan Casual, Tetap & PKWT, dan lembur Daily Worker per periode, dari file Excel dan aplikasi mobile. Dasar perhitungan Daftar Upah.",
  },
};

/**
 * Halaman UNGGAH ABSENSI / UNGGAH LEMBUR (desain v2: dulu satu halaman, kini dua), dipisah per kategori karyawan.
 *   mode "attendance" = hanya Daftar Hadir (tanpa tab kecil), tab besar Casual | Daily Worker;
 *   mode "overtime"   = tab besar Tetap & PKWT | Casual | Daily Worker, tab kecil Lembur Reguler · Lembur DW
 *                       (Tetap & PKWT dan Daily Worker hanya Lembur Reguler; Lembur DW hanya Casual).
 *   Tombol "Rekap Daftar Hadir (N)" di kanan atas = antrean absen bertanda yang belum ditinjau.
 * Susunan lama (sebelum desain v2):
 *
 *   📅 Periode [Oktober ▾][2026 ▾]                                  Status periode: [Draf]
 *   [        Karyawan Casual ✓        ][     Karyawan Daily Worker ● Belum     ]   ← tab besar (?kategori=)
 *   Karyawan Casual:
 *     [ Daftar Hadir ✓ ]  [ Lembur Reguler ✓ 37 ]  [ Lembur DW ● Belum ]           ← tab kecil (?tab=)
 *     (tab Lembur DW juga berisi Target vs Upah Lembur DW + Hitung Rekomendasi)
 *   Karyawan Daily Worker:
 *     [ Daftar Hadir ✓ ]  [ Lembur Reguler ✓ 5 ]          (tanpa kode DW & Lembur DW)
 *   ┌ kotak unggah: keterangan · terakhir diunggah · Riwayat · Unduh Template · Unggah File ┐
 *   isi: rekap daftar hadir (+ detail & koreksi)  ATAU  daftar lembur
 *
 * Alurnya:
 *   1. Pilih periode -> ambil status unggahan kedua kategori (unggahAbsensiModule.attendanceImports.getStatus)
 *   2. Unduh template kategori itu (sudah terisi data tersimpan) -> isi di Excel -> Unggah File (periksa dulu, lalu simpan)
 *   3. Setelah disimpan, status & isi tab dimuat ulang. Unggahan hanya mengganti data kategori itu.
 *   4. Kartu ringkasan biaya di setiap tab memakai angka Daftar Upah (daftarUpahModule.repository.get, diambil sekali per periode
 *      dan dimuat ulang setiap kali absensi / lembur berubah), disaring per kategori. Angka upah hanya untuk akun
 *      ber-ability upah.kelola (Admin SDM); Admin Sub Unit tidak melihat kartu biaya (server menolaknya 403).
 * Periode yang sudah dikunci (Tahap Daftar Upah) tidak bisa diunggah / dikoreksi lagi.
 */
export function UnggahAbsensiPage({ mode = "attendance" }: { mode?: UnggahMode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isOvertime = mode === "overtime";
  const categories = categoriesForPage(isOvertime);
  const baseCategory = findCategoryBySlug(searchParams.get("kategori"), isOvertime);
  // Unggah Absensi hanya daftar hadir; Unggah Lembur hanya jenis lembur.
  const category = { ...baseCategory, imports: baseCategory.imports.filter((item) => (mode === "attendance") === (item.type === "daftar_hadir")) };
  const activeConfig = findImportByTab(category, searchParams.get("tab"));
  const flaggedCount = useUnreviewedFlaggedCount();

  const [period, setPeriod] = useState<DataPeriod>(() => currentPeriod());
  const periodParam = toPeriodParam(period);
  const label = periodLabel(period);

  // Status semua kategori diambil sekaligus, supaya tanda di setiap tab besar selalu tampil.
  // Tetap & PKWT hanya ada di Unggah Lembur.
  const permanent = useLoad(
    () =>
      isOvertime
        ? unggahAbsensiModule.attendanceImports.getStatus({ period: periodParam, employee_category: "permanent_pkwt" })
        : Promise.resolve(null),
    [periodParam, isOvertime],
  );
  const casual = useLoad(
    () => unggahAbsensiModule.attendanceImports.getStatus({ period: periodParam, employee_category: "casual" }),
    [periodParam],
  );
  const dailyWorker = useLoad(
    () => unggahAbsensiModule.attendanceImports.getStatus({ period: periodParam, employee_category: "daily_worker" }),
    [periodParam],
  );
  const statusOf = (value: EmployeeCategory) =>
    value === "permanent_pkwt" ? permanent.data : value === "casual" ? casual.data : dailyWorker.data;
  const status = statusOf(category.value);
  // Gagal memuat status Tetap & PKWT hanya ditampilkan di tab itu, supaya tab Casual / Daily Worker tetap bisa dipakai.
  const error = (category.value === "permanent_pkwt" ? permanent.error : null) ?? casual.error ?? dailyWorker.error;
  // Angka upah untuk kartu ringkasan = Daftar Upah periode ini (dihitung backend), disaring per kategori.
  // Tanpa ability upah.kelola, upah tidak diambil sama sekali dan kartu biaya tidak tampil.
  // Tetap & PKWT: kartu ringkasan tetap tampil, tetapi angka upahnya "-" karena skema upahnya belum ada (ditunda).
  const canSeeWage = useAuth().can(ABILITY.wageManage);
  const showCost = canSeeWage;
  const payroll = useLoad(
    () => (canSeeWage ? daftarUpahModule.repository.get({ period: periodParam, group_by: "payroll_group" }) : Promise.resolve(null)),
    [periodParam, canSeeWage],
  );
  const costRows = payroll.data ? payrollRowsOf(payroll.data.rows, category) : null;
  // Kunci periode berlaku untuk kedua kategori.
  const locked = status?.period_status === "dikunci";

  const [uploadConfig, setUploadConfig] = useState<AttendanceImportConfig | null>(null);
  const [historyConfig, setHistoryConfig] = useState<AttendanceImportConfig | null>(null);
  // Bertambah setiap kali ada unggahan tersimpan -> isi tab dibuat ulang (data diambil lagi).
  const [version, setVersion] = useState(0);

  /** Status satu jenis unggahan pada kategori & periode yang dibuka. */
  const sectionOf = (config: AttendanceImportConfig) =>
    status?.sections.find((section) => section.import_type === config.type);

  /** Pindah kategori / tab: simpan di alamat halaman supaya tombol Back & link langsung membuka tab yang sama. */
  function changeTab(categorySlug: string, tab?: string) {
    const query = new URLSearchParams({ kategori: categorySlug });
    if (tab) query.set("tab", tab);
    router.replace(`${pathname}?${query}`, { scroll: false });
  }

  /** Setelah absensi / lembur berubah: status unggahan & angka upah dimuat ulang. */
  function reloadStatus() {
    permanent.reload();
    casual.reload();
    dailyWorker.reload();
    payroll.reload();
  }

  function afterSaved() {
    reloadStatus();
    setVersion((value) => value + 1);
  }

  /** Isi satu jenis unggahan: kotak unggah + rekap daftar hadir / daftar lembur. */
  function renderImport(config: AttendanceImportConfig) {
    return (
      <>
        <ImportSectionCard
          config={config}
          category={category}
          section={sectionOf(config)}
          period={periodParam}
          periodLabel={label}
          locked={locked}
          onUpload={() => setUploadConfig(config)}
          onShowHistory={() => setHistoryConfig(config)}
        />

        {config.type === "daftar_hadir" ? (
          <DaftarHadirTab
            key={`${category.value}-${periodParam}-${version}`}
            category={category}
            period={periodParam}
            periodLabel={label}
            locked={locked}
            showCost={showCost}
            costRows={costRows}
            costError={payroll.error}
            onChanged={() => payroll.reload()}
          />
        ) : (
          <LemburTab
            key={`${category.value}-${periodParam}-${version}`}
            config={config}
            category={category}
            period={periodParam}
            periodLabel={label}
            locked={locked}
            showCost={showCost}
            costRows={costRows}
            costError={payroll.error}
            onChanged={reloadStatus}
          />
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={MODE_TEXT[mode].title}
        description={MODE_TEXT[mode].description}
        action={
          <Button variant="outline" asChild>
            <Link href="/dashboard/rekap-daftar-hadir">
              <Flag />
              Rekap Daftar Hadir{flaggedCount ? ` (${flaggedCount})` : ""}
            </Link>
          </Button>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-5">
          <PeriodFilter
            value={period}
            onChange={setPeriod}
            firstYear={FIRST_WAGE_YEAR}
            loading={permanent.refreshing || casual.refreshing || dailyWorker.refreshing}
            action={
              status && (
                <p className="flex items-center gap-2 typo-body-s text-fg-secondary">
                  Status periode:
                  {locked ? (
                    <Badge variant="warning">
                      <Lock className="size-3" />
                      Dikunci
                    </Badge>
                  ) : (
                    <Badge variant="neutral">Draf</Badge>
                  )}
                </p>
              )
            }
          />

          {error && <PageError message={error} />}
          {locked && (
            <Alert variant="warning">
              <AlertDescription>
                Upah periode {label} sudah dikunci. Absensi hanya bisa dilihat; unggah dan koreksi tidak bisa lagi.
              </AlertDescription>
            </Alert>
          )}

          {/* Tab besar: kategori karyawan, selebar kartu. */}
          <Tabs value={category.slug} onValueChange={(slug) => changeTab(slug)}>
            <TabsList className="w-full">
              {categories.map((item) => (
                // Di HP teksnya boleh turun baris supaya tab tidak melebar keluar layar.
                <TabsTrigger key={item.value} value={item.slug} className="h-auto! min-h-[30px] flex-1 py-1 whitespace-normal">

                  {item.label}
                  <CategoryStatus status={statusOf(item.value)} mode={mode} />
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {!category.hasDwOvertime && (
            <FieldNote>
              {isOvertime ? `${category.label} tidak mendapat Lembur DW.` : "Kode DW tidak dipakai di daftar hadir karyawan Daily Worker."}
              {category.value === "permanent_pkwt" &&
                " Biaya lembur Karyawan Tetap & PKWT belum dihitung karena skema upahnya belum tersedia."}
            </FieldNote>
          )}

          {/* Unggah Absensi: satu jenis saja, tanpa tab kecil. */}
          {category.imports.length === 1 && <div className="flex flex-col gap-5">{renderImport(category.imports[0])}</div>}

          {/* Tab kecil Unggah Lembur: Casual = Lembur Reguler · Lembur DW; Daily Worker = Lembur Reguler */}
          {category.imports.length > 1 && (
          <Tabs value={activeConfig.tab} onValueChange={(tab) => changeTab(category.slug, tab)}>
            <TabsList variant="line" className="w-full justify-start overflow-x-auto">
              {category.imports.map((config) => (
                <TabsTrigger key={config.type} value={config.tab}>
                  {config.title}
                  <TabStatus config={config} section={sectionOf(config)} />
                </TabsTrigger>
              ))}
            </TabsList>

            {category.imports.map((config) => (
              <TabsContent key={config.type} value={config.tab} className="flex flex-col gap-5 pt-5">
                {renderImport(config)}
              </TabsContent>
            ))}
          </Tabs>
          )}
        </CardContent>
      </Card>

      <AttendanceImportDialog
        config={uploadConfig}
        category={category}
        period={periodParam}
        periodLabel={label}
        onClose={() => setUploadConfig(null)}
        onSaved={afterSaved}
      />
      <ImportHistorySheet
        config={historyConfig}
        category={category}
        periodLabel={label}
        batches={historyConfig ? (sectionOf(historyConfig)?.batches ?? []) : []}
        onClose={() => setHistoryConfig(null)}
      />
    </>
  );
}

/**
 * Tanda kecil di tab kecil:  ✓ sudah ada data (lembur + jumlah barisnya) · ● belum ada data · ⚠ unggahan terakhir ada konflik.
 * Jumlahnya dari SEMUA sumber (Excel, mobile, manual, rekomendasi), bukan hanya Excel.
 * Tidak tampil selama status belum dimuat.
 */
function TabStatus({ config, section }: { config: AttendanceImportConfig; section: AttendanceImportSection | undefined }) {
  if (!section) return null;

  const conflicts = section.active_batch?.conflict_count ?? 0;
  if (section.entry_count === 0) return <span className="ml-1.5 typo-body-s text-fg-tertiary">● Belum</span>;
  if (conflicts > 0) return <span className="ml-1.5 typo-body-s text-fg-warning">⚠ {conflicts} konflik</span>;

  return (
    <span className="ml-1.5 typo-body-s text-fg-success">
      ✓{config.type !== "daftar_hadir" && ` ${section.entry_count}`}
    </span>
  );
}

/**
 * Tanda kecil di tab besar (kategori):  ⚠ ada konflik di salah satu unggahan halaman ini · ✓ sudah ada data · ● belum.
 * Tidak tampil selama status belum dimuat.
 */
function CategoryStatus({ status, mode }: { status: AttendanceImportStatus | null; mode: UnggahMode }) {
  if (!status) return null;

  // Hanya jenis unggahan halaman ini (daftar hadir ATAU lembur) yang dihitung.
  const sections = status.sections.filter((section) => (mode === "attendance") === (section.import_type === "daftar_hadir"));
  const conflicts = sections.reduce((sum, section) => sum + (section.active_batch?.conflict_count ?? 0), 0);
  const filled = sections.some((section) => section.entry_count > 0);
  if (conflicts > 0) return <span className="ml-1.5 typo-body-s text-fg-warning">⚠ {conflicts} konflik</span>;
  if (!filled) return <span className="ml-1.5 typo-body-s text-fg-tertiary">● Belum</span>;

  return <span className="ml-1.5 typo-body-s text-fg-success">✓</span>;
}
