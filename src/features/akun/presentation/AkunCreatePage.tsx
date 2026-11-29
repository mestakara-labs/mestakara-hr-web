"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronLeft, Save } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";
import { toast } from "@mestakara/ui/sonner";
import { Spinner } from "@mestakara/ui/spinner";

import { FieldNote } from "@/components/shared/FieldNote";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { WizardSteps } from "@/components/shared/WizardSteps";
import { roleLabel } from "@/features/auth";
import { subUnitModule } from "@/features/sub-unit";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useLoad } from "@/hooks/useLoad";

import { akunModule } from "../akun.factory";
import { defaultManagedIds } from "../domain/managed-employee-rules";
import type { AccountEmployeeOption } from "../domain/user-account";
import { needsSubUnit } from "../domain/user-account-rules";
import { AccountFields } from "./AccountFields";
import { AccountSummaryBar, personTitle } from "./AccountSummaryBar";
import { initialValues, toCreatePayload, toEmployeeOptions, validateAkunForm, type AkunFormValues } from "./akun-form-values";
import { ManagedEmployeesCard } from "./ManagedEmployeesCard";

const LIST_URL = "/dashboard/manajemen-role";
const STEPS = ["Data Akun", "Karyawan yang Dikelola"];
/** Isian langkah 1: kalau server menolak salah satunya, kembali ke langkah 1. */
const STEP_ONE_FIELDS = ["employee_id", "role", "sub_unit_id"];

/** Halaman TAMBAH AKUN: ambil dulu pilihan karyawan & subunit, lalu tampilkan wizard. */
export function AkunCreatePage() {
  const options = useLoad(() => akunModule.repository.listEmployeeOptions(), []);
  const subUnits = useLoad(() => subUnitModule.repository.list(), []);

  if (options.loading || subUnits.loading) return <PageLoading label="Memuat data..." />;
  if (options.error || subUnits.error || !options.data || !subUnits.data) {
    return <PageError message={options.error ?? subUnits.error ?? "Data gagal dimuat."} />;
  }
  return (
    <AkunCreateWizard
      options={options.data}
      subUnits={subUnits.data.map((subUnit) => ({ id: subUnit.id, name: subUnit.name }))}
    />
  );
}

/**
 * WIZARD TAMBAH AKUN (2 langkah):
 *
 *   (1) Data Akun ───── (2) Karyawan yang Dikelola
 *
 *   Langkah 1: Karyawan, Peran, Sub Unit (+ nama/email/NIK/kata sandi abu-abu)   [Batal]      [Lanjut →]
 *   Langkah 2: ringkasan akun + tabel centang karyawan              [Batal] [← Kembali] [Simpan Akun]
 *
 * Peran Superadmin: langkah 2 dilewati, tombol Lanjut menjadi "Simpan Akun".
 * Centang bawaan = semua karyawan aktif di subunit terpilih. Kembali ke langkah 1 lalu mengganti
 * subunit = centang dikembalikan ke bawaan subunit baru.
 */
function AkunCreateWizard({ options, subUnits }: { options: AccountEmployeeOption[]; subUnits: { id: string; name: string }[] }) {
  const router = useRouter();
  const [openStep, setStep] = useState(1);
  const [values, setValues] = useState<AkunFormValues>(() => initialValues());
  const [managedIds, setManagedIds] = useState<string[]>([]);
  /** Subunit yang dipakai untuk centang bawaan terakhir; beda dengan isian = centang direset. */
  const [managedSubUnitId, setManagedSubUnitId] = useState("");
  const [managedError, setManagedError] = useState<string | undefined>();

  const isAdmin = needsSubUnit(values.role);
  const selected = options.find((option) => option.employee.id === values.employee_id);
  const subUnit = subUnits.find((item) => item.id === values.sub_unit_id);

  const { submit, check, clearError, saving, errors, formError } = useFormSubmit<AkunFormValues>({
    validate: (form) => validateAkunForm(form, options),
    onSubmit: async (form) => {
      const response = await akunModule.repository.create(toCreatePayload(form, managedIds));
      toast.success(response.message);
      router.push(LIST_URL);
    },
  });

  // Server menolak isian langkah 1 saat menyimpan dari langkah 2 -> tampilkan langkah 1 sampai isiannya diperbaiki.
  const step = Object.keys(errors).some((field) => STEP_ONE_FIELDS.includes(field)) ? 1 : openStep;

  /** Ubah satu isian (Superadmin tidak punya subunit). */
  function change<K extends keyof AkunFormValues>(key: K, value: AkunFormValues[K]) {
    setValues((previous) => {
      const next = { ...previous, [key]: value };
      if (key === "role" && !needsSubUnit(String(value))) next.sub_unit_id = "";
      return next;
    });
    clearError(key);
    // Isian langkah 1 hanya bisa diubah di langkah 1; tetap di sini setelah pesan error-nya hilang.
    setStep(1);
  }

  /** Lanjut ke langkah 2 (atau simpan langsung untuk Superadmin). */
  function next() {
    if (!isAdmin) {
      submit(values);
      return;
    }
    if (!check(values)) return;
    // Subunit baru / berganti -> centang kembali ke bawaan subunit ini.
    if (values.sub_unit_id !== managedSubUnitId) {
      setManagedIds(defaultManagedIds(options, values.sub_unit_id));
      setManagedSubUnitId(values.sub_unit_id);
    }
    setManagedError(undefined);
    setStep(2);
  }

  function save() {
    if (managedIds.length === 0) {
      setManagedError("Pilih minimal satu karyawan yang dikelola.");
      return;
    }
    submit(values);
  }

  const person = {
    name: selected?.employee.name ?? "",
    email: selected?.email ?? "",
    nik: selected?.employee.nik ?? "",
  };

  return (
    <div className="flex w-full flex-col gap-5">
      {/* Judul + tombol kembali (ke daftar akun) */}
      <div className="flex items-start gap-3">
        <Button variant="outline" size="icon" asChild className="shrink-0 rounded-full">
          <Link href={LIST_URL} aria-label="Kembali">
            <ChevronLeft />
          </Link>
        </Button>
        <div className="min-w-0">
          <h1 className="typo-h3 text-fg-heading">Tambah Akun</h1>
          <p className="mt-1 typo-body-m text-fg-secondary">
            {step === 1
              ? "Akun login untuk Superadmin atau Admin Sub Unit. Satu karyawan paling banyak satu akun."
              : "Pilih karyawan yang boleh dilihat dan dikelola admin ini."}
          </p>
        </div>
      </div>

      {isAdmin && (
        <Card>
          <CardContent>
            <WizardSteps steps={STEPS} currentStep={step} onStepClick={setStep} />
          </CardContent>
        </Card>
      )}

      {formError && (
        <Alert variant="danger">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      {step === 1 && (
        <Card>
          <CardContent className="flex flex-col gap-5">
            <AccountFields
              values={values}
              onChange={change}
              errors={errors}
              disabled={saving}
              employeeOptions={toEmployeeOptions(options)}
              person={person}
              subUnitOptions={subUnits.map((item) => ({ value: item.id, label: item.name }))}
              isCreate
            />
            <FieldNote>
              kalau Peran = Superadmin, Langkah 2 dilewati (Superadmin mengelola semua karyawan) dan tombol Lanjut
              berganti menjadi Simpan Akun.
            </FieldNote>
          </CardContent>
        </Card>
      )}

      {step === 2 && subUnit && (
        <>
          <AccountSummaryBar
            title={personTitle(person.name, person.nik)}
            subtitle={[roleLabel(values.role), subUnit.name, person.email].filter(Boolean).join(" · ")}
          />
          <ManagedEmployeesCard
            options={options}
            subUnit={subUnit}
            selectedIds={managedIds}
            onChange={(ids) => {
              setManagedIds(ids);
              setManagedError(undefined);
            }}
            defaultIds={defaultManagedIds(options, subUnit.id)}
            mode="create"
            error={managedError}
          />
        </>
      )}

      {/* Tombol bawah */}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
        <Button variant="outline" size="lg" asChild>
          <Link href={LIST_URL}>Batal</Link>
        </Button>
        <div className="flex flex-col-reverse gap-2 sm:ml-auto sm:flex-row">
          {step === 2 && (
            <Button type="button" variant="outline" size="lg" onClick={() => setStep(1)} disabled={saving}>
              <ArrowLeft />
              Kembali
            </Button>
          )}
          {step === 1 && isAdmin ? (
            <Button type="button" size="lg" onClick={next} disabled={saving}>
              Lanjut
              <ArrowRight />
            </Button>
          ) : (
            <Button type="button" size="lg" onClick={step === 1 ? next : save} disabled={saving}>
              {saving ? <Spinner /> : <Save />}
              {saving ? "Menyimpan..." : "Simpan Akun"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
