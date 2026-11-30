"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronLeft, CircleHelp, RotateCw, Save, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";
import { toast } from "@mestakara/ui/sonner";
import { Spinner } from "@mestakara/ui/spinner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { WizardSteps } from "@/components/shared/WizardSteps";
import { formatDate } from "@/lib/date";
import { ApiError } from "@/lib/http-client";
import type { ActivationResource } from "../domain/employee-activation";
import { penambahanModule } from "../penambahan.factory";

import {
  checkBasisStep,
  checkEmployeeStep,
  checkPlacementStep,
  countMissingDocuments,
  initialValues,
  newItem,
  PENAMBAHAN_STEPS,
  stepOfError,
  toFormData,
  type PenambahanData,
  type PenambahanFormValues,
  type StepErrors,
} from "./penambahan-form-values";
import { findCandidates, PickEmployeeDialog } from "./PickEmployeeDialog";
import { StepDasarDokumen } from "./StepDasarDokumen";
import { StepDataKaryawan } from "./StepDataKaryawan";
import { StepPenempatan } from "./StepPenempatan";
import { StepTinjau } from "./StepTinjau";

export const PENAMBAHAN_URL = "/dashboard/penambahan";
const LAST_STEP = PENAMBAHAN_STEPS.length;

/** Pop-up yang sedang terbuka. */
type OpenDialog = "none" | "pick" | "document-warning" | "confirm-save";

/** Hasil kirim ke server: usulan tersimpan, atau gagal (`invalid` = ditolak 422, isian ditandai). */
type SendResult = { ok: true; data: ActivationResource } | { ok: false; invalid: boolean };

/** Tanggal hari ini di WIB ("YYYY-MM-DD"), sama dengan acuan TMT di server. */
function todayWib(): string {
  return new Date(Date.now() + 7 * 60 * 60_000).toISOString().slice(0, 10);
}

interface PenambahanWizardProps {
  /** Usulan Draf yang dilanjutkan. Kosongkan untuk usulan baru. */
  activation?: ActivationResource;
  data: PenambahanData;
  /** Langkah yang dibuka pertama kali (mis. kembali dari form karyawan = 1) */
  initialStep: number;
}

/**
 * WIZARD PENAMBAHAN KARYAWAN, 4 langkah:
 *
 *   1. Data Karyawan                tambah karyawan baru (halaman form) / pilih Belum Aktif & Nonaktif
 *   2. Dasar Penambahan & Dokumen   jenis, TMT, unit asal; dokumen kolektif / per orang (opsional)
 *   3. Penempatan                   rencana jabatan per karyawan (boleh dilewati)
 *   4. Tinjau & Simpan              peringatan dokumen kosong -> konfirmasi -> BERLAKU
 *
 * "Simpan sebagai Draf" bisa kapan saja. Sebelum membuka halaman form karyawan, dan setiap kali "Lanjut"
 * dari langkah 2 & 3, usulan otomatis disimpan sebagai Draf supaya memo & penempatan tidak hilang bila
 * "Simpan & Berlakukan" gagal (mis. diblokir firewall hosting).
 */
export function PenambahanWizard({ activation, data, initialStep }: PenambahanWizardProps) {
  const router = useRouter();
  const [activationId, setActivationId] = useState<string | null>(activation?.id ?? null);
  const [values, setValues] = useState<PenambahanFormValues>(() => initialValues(activation));
  const [step, setStep] = useState(initialStep);
  const [errors, setErrors] = useState<StepErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [openDialog, setOpenDialog] = useState<OpenDialog>("none");
  /** "Simpan & Berlakukan" gagal bukan karena isian (jaringan / firewall): tampilkan tombol coba lagi. */
  const [submitFailed, setSubmitFailed] = useState(false);

  /** Periksa isian satu langkah. */
  function checkStep(stepNumber: number): StepErrors {
    if (stepNumber === 1) return checkEmployeeStep(values, data);
    if (stepNumber === 2) return checkBasisStep(values, data);
    if (stepNumber === 3) return checkPlacementStep(values, data);
    return {};
  }

  function openStep(stepNumber: number) {
    setStep(stepNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Isian langkah ini yang belum benar. Selama masih ada, tombol "Lanjut" tidak bisa diklik.
  const stepErrors = checkStep(step);
  const missingMessages = [...new Set(Object.values(stepErrors))];
  const canGoNext = missingMessages.length === 0;
  // Pesan di bawah isian: error dari server + isian langkah ini yang belum benar.
  const shownErrors: StepErrors = { ...stepErrors, ...errors };

  /**
   * Kirim ke server. Isian TIDAK pernah dibuang saat gagal: pesan ditampilkan dan isian tetap di form.
   * 422 -> isian bermasalah ditandai & langkahnya dibuka.
   */
  async function send(action: "draft" | "submit"): Promise<SendResult> {
    setSaving(true);
    setFormError(null);
    try {
      const form = toFormData(values, action);
      const response = activationId
        ? await penambahanModule.repository.update(activationId, form)
        : await penambahanModule.repository.create(form);
      setActivationId(response.data.id);
      return { ok: true, data: response.data };
    } catch (error) {
      if (error instanceof ApiError && error.status === 422 && error.errors) {
        const serverErrors = Object.fromEntries(Object.entries(error.errors).map(([field, messages]) => [field, messages[0]]));
        setErrors(serverErrors);
        openStep(Math.min(...Object.keys(serverErrors).map(stepOfError)));
        setFormError(error.message);
        return { ok: false, invalid: true };
      }
      setFormError(error instanceof ApiError ? error.message : "Usulan gagal disimpan. Silakan coba lagi.");
      return { ok: false, invalid: false };
    } finally {
      setSaving(false);
    }
  }

  /**
   * Usulan tersimpan sebagai Draf: isian diganti versi server (id baris tetap, file sudah tersimpan),
   * supaya penyimpanan berikutnya tidak membuat baris / file ganda.
   */
  function adoptSaved(saved: ActivationResource) {
    setValues(initialValues(saved));
  }

  /** "Simpan sebagai Draf" lalu buka detail usulan. */
  async function saveDraft() {
    const result = await send("draft");
    if (!result.ok) return;
    toast.success("Draf usulan penambahan berhasil disimpan.");
    router.push(`${PENAMBAHAN_URL}/${result.data.id}`);
  }

  /** Simpan Draf dulu, lalu buka halaman form karyawan (baru / ubah). */
  async function saveDraftAndOpen(path: (id: string) => string) {
    const result = await send("draft");
    if (result.ok) router.push(path(result.data.id));
  }

  /**
   * "Lanjut". Dari langkah 2 & 3 (memo, penempatan) usulan disimpan dulu sebagai Draf.
   * Ditolak karena isian (422) -> tetap di sini; gagal karena jaringan / firewall -> tetap lanjut
   * (isian masih ada di form, pesan peringatannya tampil).
   */
  async function goNext() {
    setErrors({});
    if (step >= 2) {
      const result = await send("draft");
      if (result.ok) adoptSaved(result.data);
      else if (result.invalid) return;
    }
    openStep(step + 1);
  }

  /** "Simpan & Berlakukan" di langkah terakhir: semua langkah diperiksa dulu. */
  function askToSubmit() {
    for (let stepNumber = 1; stepNumber < LAST_STEP; stepNumber++) {
      if (Object.keys(checkStep(stepNumber)).length > 0) {
        openStep(stepNumber);
        return;
      }
    }
    setOpenDialog(countMissingDocuments(values) > 0 ? "document-warning" : "confirm-save");
  }

  async function submit() {
    setOpenDialog("none");
    setSubmitFailed(false);
    const result = await send("submit");
    if (!result.ok) {
      setSubmitFailed(!result.invalid);
      return;
    }
    const saved = result.data;
    // TMT setelah hari ini: karyawan masih Belum Aktif sampai TMT-nya (bukan gagal).
    const today = todayWib();
    const futureDates = [...new Set(saved.items.map((item) => item.effective_date).filter((date) => date > today))].sort();
    toast.success(`Usulan penambahan berlaku untuk ${saved.items.length} karyawan.`, {
      description: futureDates.length
        ? `Karyawan akan Aktif mulai ${futureDates.map(formatDate).join(", ")} (TMT Aktif). Sampai tanggal itu statusnya masih Belum Aktif.`
        : undefined,
    });
    router.push(`${PENAMBAHAN_URL}/${saved.id}`);
  }

  const stepProps = { values, setValues, errors: shownErrors, disabled: saving, data };
  const missingDocumentCount = countMissingDocuments(values);

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex items-start gap-3">
        <Button variant="outline" size="icon" asChild className="shrink-0 rounded-full">
          <Link href={activationId ? `${PENAMBAHAN_URL}/${activationId}` : PENAMBAHAN_URL} aria-label="Kembali">
            <ChevronLeft />
          </Link>
        </Button>
        <div className="min-w-0">
          <h1 className="typo-h3 text-fg-heading">{activationId ? "Lanjutkan Usulan Penambahan" : "Penambahan Karyawan"}</h1>
          <p className="mt-1 typo-body-m text-fg-secondary">
            Tambahkan satu atau beberapa karyawan sekaligus: penerimaan baru, mutasi masuk, atau pengaktifan kembali.
          </p>
        </div>
      </div>

      <Card>
        <CardContent>
          <WizardSteps steps={PENAMBAHAN_STEPS} currentStep={step} onStepClick={openStep} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-5">
          {formError && (
            <Alert variant="danger">
              <AlertDescription>
                <p>{formError}</p>
                {submitFailed && (
                  <>
                    <p className="mt-1">
                      Usulan belum diberlakukan. Isian Anda masih ada
                      {activationId ? " dan sudah tersimpan sebagai Draf" : ""}; coba lagi beberapa saat lagi.
                    </p>
                    <Button type="button" variant="outline" size="sm" className="mt-2" onClick={submit} disabled={saving}>
                      {saving ? <Spinner /> : <RotateCw />}
                      Coba Lagi
                    </Button>
                  </>
                )}
              </AlertDescription>
            </Alert>
          )}

          {step === 1 && (
            <StepDataKaryawan
              {...stepProps}
              onAddNew={() => saveDraftAndOpen((id) => `${PENAMBAHAN_URL}/${id}/karyawan/baru`)}
              onPick={() => setOpenDialog("pick")}
              onEdit={(employeeId) => saveDraftAndOpen((id) => `${PENAMBAHAN_URL}/${id}/karyawan/${employeeId}/edit`)}
              onRemove={(itemId) =>
                setValues((previous) => ({ ...previous, items: previous.items.filter((item) => item.id !== itemId) }))
              }
            />
          )}
          {step === 2 && <StepDasarDokumen {...stepProps} />}
          {step === 3 && <StepPenempatan {...stepProps} />}
          {step === 4 && <StepTinjau values={values} data={data} />}
        </CardContent>
      </Card>

      {/* Kenapa "Lanjut" belum bisa diklik */}
      {step < LAST_STEP && !canGoNext && (
        <p className="typo-body-s text-fg-secondary sm:text-right">
          Lengkapi dulu untuk melanjutkan: <span className="text-fg-warning">{missingMessages.join(" · ")}</span>
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Button type="button" variant="ghost" onClick={saveDraft} disabled={saving}>
          <Save />
          Simpan sebagai Draf
        </Button>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          {step > 1 && (
            <Button type="button" variant="outline" onClick={() => openStep(step - 1)} disabled={saving}>
              <ArrowLeft />
              Kembali
            </Button>
          )}
          {step < LAST_STEP ? (
            <Button type="button" onClick={goNext} disabled={saving || !canGoNext}>
              {saving && <Spinner />}
              {step === 3 && values.items.every((item) => !item.has_placement) ? "Lewati" : "Lanjut"}
              <ArrowRight />
            </Button>
          ) : (
            <Button type="button" onClick={askToSubmit} disabled={saving}>
              {saving && <Spinner />}
              Simpan &amp; Berlakukan
            </Button>
          )}
        </div>
      </div>

      <PickEmployeeDialog
        open={openDialog === "pick"}
        candidates={findCandidates(data, values.items.map((item) => item.employee_id), activationId)}
        onClose={() => setOpenDialog("none")}
        onPick={(employees) =>
          setValues((previous) => ({ ...previous, items: [...previous.items, ...employees.map(newItem)] }))
        }
      />

      {/* Pop-up peringatan: dokumen dasar belum lengkap */}
      <ConfirmDialog
        open={openDialog === "document-warning"}
        icon={TriangleAlert}
        tone="warning"
        title="Dokumen dasar penambahan belum diunggah"
        description={
          <>
            <p>
              Dokumen dasar belum diunggah untuk <strong>{missingDocumentCount} karyawan</strong>. Dokumen (SK / Memo /
              Nota Dinas, dll.) sangat disarankan sebagai dasar penambahan karyawan.
            </p>
            <p className="mt-2">Dokumen bisa diunggah nanti dari halaman detail usulan. Tetap lanjutkan?</p>
          </>
        }
        cancelLabel="Lengkapi Dulu"
        confirmLabel="Tetap Lanjutkan"
        onCancel={() => {
          setOpenDialog("none");
          openStep(2);
        }}
        onConfirm={() => setOpenDialog("confirm-save")}
      />

      {/* Pop-up konfirmasi sebelum usulan diberlakukan */}
      <ConfirmDialog
        open={openDialog === "confirm-save"}
        icon={CircleHelp}
        tone="info"
        title="Berlakukan usulan penambahan?"
        description={
          <>
            <p>
              <strong>{values.items.length} karyawan</strong> akan menjadi <strong>Aktif</strong> mulai TMT Aktif
              masing-masing{values.items.some((item) => item.has_placement) && ", dan penugasan jabatannya dibuat"}.
            </p>
            <p className="mt-2">Setelah berlaku, usulan hanya bisa diunggah dokumennya atau dibatalkan.</p>
          </>
        }
        cancelLabel="Periksa Lagi"
        confirmLabel="Ya, Berlakukan"
        onCancel={() => setOpenDialog("none")}
        onConfirm={submit}
      />
    </div>
  );
}
