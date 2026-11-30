"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CircleCheck, FileSpreadsheet, Link2, RefreshCw } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { Field, FieldLabel } from "@mestakara/ui/field";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";
import { toast } from "@mestakara/ui/sonner";
import { Spinner } from "@mestakara/ui/spinner";

import { FieldNote } from "@/components/shared/FieldNote";
import { FileUploadField } from "@/components/shared/FileUploadField";
import { RequiredMark } from "@/components/shared/RequiredMark";
import { lockedSubUnitId } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { PeriodFilter } from "@/features/karyawan/ui";
import { FIRST_WAGE_YEAR } from "@/features/skema-upah";
import { subUnitModule } from "@/features/sub-unit";
import { useLoad } from "@/hooks/useLoad";
import { formatFileSize } from "@/lib/file-rules";
import { currentPeriod, parsePeriodParam, toPeriodParam, type DataPeriod } from "@/lib/period-rules";

import { konversiFingerPrintModule } from "../konversi-finger-print.factory";
import type { ConversionCategory, FingerprintConversion } from "../domain/fingerprint-conversion";
import { CONVERSION_CATEGORIES, CONVERSION_MENU_URL, FINGERPRINT_FILE_RULE } from "../domain/fingerprint-rules";

import { conversionErrorOf } from "./conversion-error";
import { ConversionRulesCard } from "./ConversionRulesCard";
import { FileNotRecognizedDialog, PeriodMismatchDialog } from "./FileErrorDialogs";
import { FileReadResultCard } from "./FileReadResultCard";
import { StepFooter } from "./StepFooter";
import { formatShortDateTime } from "./TwoLine";

interface UploadStepProps {
  /** Draf yang sudah dibaca; null = belum ada file */
  conversion: FingerprintConversion | null;
  /** Konversi sudah diterapkan / tergantikan: hanya dilihat */
  readOnly: boolean;
  /** File berhasil dibaca -> draf baru (alamat diganti ke id-nya) */
  onRead: (conversion: FingerprintConversion) => void;
  onNext: () => void;
}

/**
 * LANGKAH 1: UNGGAH FILE.
 *
 *   ┌ Tujuan Daftar Hadir ─────────────────────────┐  ┌ Aturan Konversi ───────┐
 *   │ Periode* [Okt ▾][2026 ▾]  Kelompok* [Casual ▾] │  │ ① Ada scan → K          │
 *   │ Subunit [Semua subunit ▾]                     │  │ ③ Shift malam ... [● ] │
 *   └───────────────────────────────────────────────┘  └────────────────────────┘
 *   ┌ File dari Mesin Finger Print ─────────────────┐
 *   │ [ Tarik & lepas file / Pilih File ]  -> langsung dibaca server
 *   │ 📄 Finger Print Oktober 2026.xlsx · 0,6 MB  [✓ Berhasil dibaca] [Ganti File]
 *   └───────────────────────────────────────────────┘
 *   ┌ Hasil Pembacaan File ─ periode di file, dicetak, jumlah ID, pratinjau 5 tanggal ┐
 *   [Batal]                                                             [Lanjutkan →]
 *
 * Isian Periode / Kelompok / Subunit dikunci setelah file dibaca; tekan "Ganti File" untuk mengubahnya
 * (draf lama diganti draf baru, lihat replace_conversion_id). Admin Sub Unit terkunci ke subunitnya.
 * Galat periode berbeda & file tidak dikenali tampil sebagai pop up.
 */
export function UploadStep({ conversion, readOnly, onRead, onNext }: UploadStepProps) {
  const router = useRouter();
  const { user } = useAuth();
  const lockedSubUnit = lockedSubUnitId(user);
  const subUnits = useLoad(() => subUnitModule.repository.list(), []);

  const [period, setPeriod] = useState<DataPeriod>(
    () => (conversion ? parsePeriodParam(conversion.period) : null) ?? currentPeriod(),
  );
  const [category, setCategory] = useState<ConversionCategory>(conversion?.employee_category ?? "casual");
  const [subUnitId, setSubUnitId] = useState<string>(conversion?.sub_unit?.id ?? lockedSubUnit ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [reading, setReading] = useState(false);
  /** true setelah "Ganti File" ditekan: isian dibuka lagi, draf lama akan diganti */
  const [replacing, setReplacing] = useState(false);
  const [mismatch, setMismatch] = useState<{ filePeriod: string; message: string } | null>(null);
  const [notRecognized, setNotRecognized] = useState<string | null>(null);

  const hasRead = conversion !== null && !replacing;
  const fieldsLocked = hasRead || reading || readOnly;

  /** Kirim file ke server untuk dibaca. `periodOverride` = "Pakai Periode <bulan file>". */
  async function read(selectedFile: File, periodOverride?: DataPeriod) {
    setReading(true);
    try {
      const response = await konversiFingerPrintModule.conversions.upload({
        file: selectedFile,
        period: toPeriodParam(periodOverride ?? period),
        employee_category: category,
        sub_unit_id: subUnitId || null,
        // Draf lama dari wizard ini diganti, supaya riwayat tidak menumpuk.
        replace_conversion_id: conversion?.status === "draft" ? conversion.id : null,
      });
      toast.success(response.message || "File berhasil dibaca");
      setReplacing(false);
      onRead(response.data);
    } catch (readError) {
      const { code, message, filePeriod } = conversionErrorOf(readError);
      if (code === "period_mismatch" && filePeriod) setMismatch({ filePeriod, message });
      else if (code === "file_not_recognized") setNotRecognized(message);
      else toast.error(message);
    } finally {
      setReading(false);
    }
  }

  function chooseFile(selected: File | null) {
    setFile(selected);
    if (selected) read(selected);
  }

  /** Buang file terpilih supaya user memilih file lain. */
  function resetFile() {
    setFile(null);
    setMismatch(null);
    setNotRecognized(null);
  }

  function applyFilePeriod(filePeriod: string) {
    const target = parsePeriodParam(filePeriod);
    setMismatch(null);
    if (!target || !file) return;
    setPeriod(target);
    read(file, target);
  }

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Tujuan Daftar Hadir</CardTitle>
              <CardDescription>Hasil konversi mengisi Daftar Hadir pada periode dan kelompok ini.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {/* PeriodFilter sudah berlabel "Periode Data" dan membatasi bulan sampai bulan berjalan. */}
              <fieldset disabled={fieldsLocked} className="contents">
                <PeriodFilter value={period} onChange={setPeriod} firstYear={FIRST_WAGE_YEAR} loading={false} />
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="employee_category">
                    Kelompok Daftar Hadir <RequiredMark />
                  </FieldLabel>
                  <NativeSelect
                    id="employee_category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value as ConversionCategory)}
                    disabled={fieldsLocked}
                    className="w-full"
                  >
                    {CONVERSION_CATEGORIES.map((item) => (
                      <NativeSelectOption key={item.value} value={item.value}>
                        {item.label}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="sub_unit_id">Subunit</FieldLabel>
                  <NativeSelect
                    id="sub_unit_id"
                    value={subUnitId}
                    onChange={(event) => setSubUnitId(event.target.value)}
                    disabled={fieldsLocked || lockedSubUnit !== null}
                    className="w-full"
                  >
                    {lockedSubUnit === null && <NativeSelectOption value="">Semua subunit</NativeSelectOption>}
                    {(subUnits.data ?? [])
                      .filter((subUnit) => lockedSubUnit === null || subUnit.id === lockedSubUnit)
                      .map((subUnit) => (
                        <NativeSelectOption key={subUnit.id} value={subUnit.id}>
                          {subUnit.name}
                        </NativeSelectOption>
                      ))}
                  </NativeSelect>
                  {lockedSubUnit !== null && <FieldNote>Admin Sub Unit hanya mengonversi karyawan yang dikelolanya.</FieldNote>}
                </Field>
              </div>
              {hasRead && !readOnly && (
                <FieldNote>tekan &quot;Ganti File&quot; untuk mengubah periode, kelompok, atau subunit.</FieldNote>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>File dari Mesin Finger Print</CardTitle>
              <CardDescription>
                Ekspor laporan &quot;Daftar Catatan&quot; dari mesin/aplikasi finger print: satu baris per ID, kolom tanggal
                berisi jam scan.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {hasRead ? (
                <div className="flex flex-col gap-3 rounded-xl border border-dashed border-brand bg-brand-subtle p-4 sm:flex-row sm:items-center">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface">
                    <FileSpreadsheet className="size-5 text-fg-brand" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate typo-label-m text-fg-heading">{conversion.file_name}</span>
                    <span className="typo-body-s text-fg-secondary">
                      {formatFileSize(conversion.file_size)} · dibaca {formatShortDateTime(conversion.created_at)}
                    </span>
                  </span>
                  <Badge variant="success">
                    <CircleCheck />
                    Berhasil dibaca
                  </Badge>
                  {!readOnly && (
                    <Button variant="outline" size="sm" onClick={() => setReplacing(true)}>
                      <RefreshCw />
                      Ganti File
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  <FileUploadField
                    id="fingerprint_file"
                    rule={FINGERPRINT_FILE_RULE}
                    file={file}
                    onChange={chooseFile}
                    disabled={reading}
                  />
                  {reading && (
                    <p className="flex items-center gap-2 typo-body-s text-fg-secondary">
                      <Spinner className="size-4" />
                      Membaca file...
                    </p>
                  )}
                  <FieldNote>berisi satu sheet laporan finger print. File langsung dibaca setelah dipilih.</FieldNote>
                </>
              )}
              <p className="flex items-start gap-2 rounded-lg bg-subtle px-3 py-2.5 typo-body-s text-fg-secondary">
                <Link2 className="mt-0.5 size-4 shrink-0" />
                ID mesin dicocokkan otomatis ke No. Registrasi karyawan. Nomor di mesin berbeda? Cocokkan manual di langkah
                berikutnya.
              </p>
            </CardContent>
          </Card>

          {hasRead && <FileReadResultCard conversion={conversion} />}
        </div>

        <div className="flex flex-col gap-5">
          <ConversionRulesCard disabled={readOnly} />
          <Alert variant="info">
            <AlertDescription>Hasil konversi belum mengubah Daftar Hadir sampai Anda menekan Terapkan di langkah 4.</AlertDescription>
          </Alert>
        </div>
      </div>

      <StepFooter backLabel="Batal" onBack={() => router.push(CONVERSION_MENU_URL)}>
        <Button onClick={onNext} disabled={!hasRead}>
          Lanjutkan
          <ArrowRight />
        </Button>
      </StepFooter>

      <PeriodMismatchDialog
        filePeriod={mismatch?.filePeriod ?? null}
        selectedPeriod={toPeriodParam(period)}
        message={mismatch?.message ?? ""}
        onChangeFile={resetFile}
        onUseFilePeriod={applyFilePeriod}
      />
      <FileNotRecognizedDialog
        open={notRecognized !== null}
        message={notRecognized ?? ""}
        onPickOther={resetFile}
      />
    </>
  );
}
