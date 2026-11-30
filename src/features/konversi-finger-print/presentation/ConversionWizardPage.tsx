"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Badge } from "@mestakara/ui/badge";
import { Card, CardContent } from "@mestakara/ui/card";

import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { WizardSteps } from "@/components/shared/WizardSteps";
import { useLoad } from "@/hooks/useLoad";

import { konversiFingerPrintModule } from "../konversi-finger-print.factory";
import type { FingerprintConversion } from "../domain/fingerprint-conversion";
import {
  CONVERSION_STEPS,
  CONVERSION_WIZARD_URL,
  conversionStatusOf,
  parseWizardStep,
  wizardUrl,
  type WizardStep,
} from "../domain/fingerprint-rules";

import { DoneStep } from "./DoneStep";
import { MatchStep } from "./MatchStep";
import { PreviewStep } from "./PreviewStep";
import { UploadStep } from "./UploadStep";

/**
 * WIZARD "KONVERSI FILE BARU" (4 langkah). Draf & langkah disimpan di alamat:
 *
 *   /dashboard/kehadiran/konversi-finger-print/baru                      langkah 1, belum ada draf
 *   /dashboard/kehadiran/konversi-finger-print/baru?id=konv-7&langkah=2  draf konv-7, langkah 2
 *
 *   (1)───────(2)───────(3)───────(4)
 *   Unggah    Cocokkan  Pratinjau Terapkan
 *   File      Karyawan  Daftar
 *                       Hadir
 *
 * Konversi yang sudah Diterapkan / Tergantikan hanya bisa DILIHAT: pencocokan & tombol Terapkan disembunyikan.
 * Langkah 4 (Selesai) hanya untuk konversi yang sudah diterapkan.
 */
export function ConversionWizardPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const requestedStep = parseWizardStep(searchParams.get("langkah"));

  const { data: conversion, loading, error, reload } = useLoad(
    () => (id ? konversiFingerPrintModule.conversions.get(id) : Promise.resolve(null)),
    [id],
  );

  /** Pindah langkah (alamat diganti, jadi tombol Back browser kembali ke langkah sebelumnya). */
  function goTo(step: WizardStep, targetId: string | null = id) {
    router.push(targetId ? wizardUrl(targetId, step) : CONVERSION_WIZARD_URL, { scroll: true });
  }

  /** Langkah yang benar-benar dibuka: tanpa draf hanya langkah 1; langkah 4 hanya bila sudah diterapkan. */
  function effectiveStep(current: FingerprintConversion | null): WizardStep {
    if (!current) return 1;
    if (requestedStep === 4 && current.status !== "applied") return 3;
    return requestedStep;
  }

  const step = effectiveStep(conversion);
  const readOnly = conversion !== null && conversion.status !== "draft";
  const status = conversion ? conversionStatusOf(conversion) : null;

  return (
    <>
      <PageHeader
        title="Konversi Finger Print"
        description="Ubah file ekspor mesin finger print menjadi template Daftar Hadir periode terpilih, lalu terapkan ke Unggah Absensi."
        action={status && <Badge variant={status.tone}>{status.label}</Badge>}
      />

      <Card>
        <CardContent>
          <WizardSteps
            steps={CONVERSION_STEPS}
            // Setelah diterapkan semua langkah dianggap lewat (centang), langkah 4 = Selesai.
            currentStep={step === 4 ? 5 : step}
            onStepClick={(target) => goTo(target as WizardStep)}
          />
        </CardContent>
      </Card>

      {id && loading && <PageLoading />}
      {error && <PageError message={error} />}

      {!error && !(id && loading) && (
        <>
          {step === 1 && (
            <UploadStep
              key={conversion?.id ?? "baru"}
              conversion={conversion}
              readOnly={readOnly}
              onRead={(created) => router.replace(wizardUrl(created.id, 1), { scroll: false })}
              onNext={() => goTo(2)}
            />
          )}
          {step === 2 && conversion && (
            <MatchStep
              conversion={conversion}
              readOnly={readOnly}
              onBack={() => goTo(1)}
              onNext={() => goTo(3)}
              onMappingsSaved={reload}
            />
          )}
          {step === 3 && conversion && (
            <PreviewStep
              conversion={conversion}
              readOnly={readOnly}
              onBack={() => goTo(2)}
              onApplied={() => {
                reload();
                goTo(4);
              }}
            />
          )}
          {step === 4 && conversion && <DoneStep conversion={conversion} onShowPreview={() => goTo(3)} />}
        </>
      )}
    </>
  );
}
