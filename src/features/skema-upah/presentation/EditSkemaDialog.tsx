"use client";

import { useState } from "react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { toast } from "@mestakara/ui/sonner";

import { FormDialog } from "@/components/shared/FormDialog";
import { DateField, SearchSelectField, TextAreaField, TextField, type SelectOption } from "@/components/shared/FormFields";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useLoad } from "@/hooks/useLoad";
import { requireSelection, requireText } from "@/lib/validation";
import { costCenterModule } from "@/features/cost-center";

import { skemaUpahModule } from "../skema-upah.factory";
import { checkWageScheme } from "../domain/wage-rules";
import type { WageEmployeeResource, WageSchemePayload } from "../domain/wage";

import { toEmployeeSkemaForm, toSchemeValues, type EmployeeSkemaFormValues, type SkemaFormValues } from "./skema-upah-form-values";
import { WageSchemeFields } from "./WageSchemeFields";

interface EditSkemaDialogProps {
  /** Karyawan yang skemanya diubah. null = dialog tertutup. */
  target: WageEmployeeResource | null;
  payrollGroupOptions: SelectOption[];
  onClose: () => void;
  /** Dipanggil setelah berhasil disimpan (untuk memuat ulang tabel) */
  onSaved: () => void;
}

/**
 * Dialog UBAH SKEMA UPAH satu karyawan:
 *
 *   ┌ Ubah Skema Upah — Asep Saepudin ─────────────── × ┐
 *   │ isian skema (WageSchemeFields)                      │
 *   │ Cost Center [4A44AGR007 — Tiket & Parkir ▾]         │
 *   │ Nama Bank [BRI]  No. Rekening [...]  Atas Nama [...] │
 *   │ Berlaku Mulai [1 Okt 2026]   Keterangan [...]       │
 *   │                                 [Batal] [Simpan]    │
 *   └─────────────────────────────────────────────────────┘
 *
 * Simpan = menambah catatan riwayat baru; skema lama tetap tersimpan di Riwayat.
 * Cost center & rekening wajib ikut dikirim (terisi dari yang berlaku); server hanya mencatat riwayat
 * baru keduanya bila nilainya berbeda dari yang berlaku pada tanggal Berlaku Mulai.
 */
export function EditSkemaDialog(props: EditSkemaDialogProps) {
  if (!props.target) return null;
  // `key` = isian diisi ulang setiap kali dialog dibuka untuk karyawan lain.
  return <EditSkemaDialogContent key={props.target.id} {...props} target={props.target} />;
}

function EditSkemaDialogContent({
  target,
  payrollGroupOptions,
  onClose,
  onSaved,
}: EditSkemaDialogProps & { target: WageEmployeeResource }) {
  const [values, setValues] = useState<EmployeeSkemaFormValues>(() => toEmployeeSkemaForm(target));
  const { data: costCenters } = useLoad(() => costCenterModule.repository.list(), []);
  const costCenterOptions = (costCenters ?? []).map((costCenter) => ({
    value: costCenter.id,
    label: `${costCenter.code} — ${costCenter.name}`,
  }));

  const { submit, clearError, saving, errors, formError } = useFormSubmit<EmployeeSkemaFormValues>({
    validate: (form) => ({
      ...checkWageScheme(form),
      effective_date: requireText(form.effective_date, "Berlaku Mulai"),
      cost_center_id: requireSelection(form.cost_center_id, "Cost Center"),
      bank_name: requireText(form.bank_name, "Nama Bank"),
      account_number: requireText(form.account_number, "No. Rekening"),
      account_holder: requireText(form.account_holder, "Atas Nama"),
    }),
    onSubmit: async (form) => {
      const payload: WageSchemePayload = {
        ...toSchemeValues(form),
        effective_date: form.effective_date,
        notes: form.notes.trim(),
        cost_center_id: form.cost_center_id,
        bank_name: form.bank_name.trim(),
        account_number: form.account_number,
        account_holder: form.account_holder.trim(),
      };
      await skemaUpahModule.repository.createForEmployee(target.id, payload);

      toast.success(`Skema upah ${target.name} berhasil disimpan`);
      onSaved();
      onClose();
    },
  });

  /** Ubah satu isian, sekaligus hapus pesan error isian itu. */
  function changeValue<K extends keyof EmployeeSkemaFormValues>(key: K, value: EmployeeSkemaFormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    clearError(key);
  }

  /** Sama seperti changeValue, untuk isian skema (WageSchemeFields hanya mengenal isian skema). */
  function changeSchemeValue<K extends keyof SkemaFormValues>(key: K, value: SkemaFormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    clearError(key);
  }

  return (
    <FormDialog
      open
      title={`${target.wage_scheme ? "Ubah" : "Atur"} Skema Upah — ${target.name}`}
      description="Perubahan disimpan sebagai riwayat baru; skema lama tetap tersimpan dan tetap dipakai untuk periode sebelumnya."
      saveLabel={saving ? "Menyimpan..." : "Simpan Skema"}
      onSave={() => submit(values)}
      onClose={onClose}
    >
      {formError && (
        <Alert variant="danger">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <WageSchemeFields
        values={values}
        onChange={changeSchemeValue}
        errors={errors}
        disabled={saving}
        payrollGroupOptions={payrollGroupOptions}
      />

      <SearchSelectField
        id="cost_center_id"
        label="Cost Center"
        required
        options={costCenterOptions}
        value={values.cost_center_id}
        onChange={(value) => changeValue("cost_center_id", value)}
        error={errors.cost_center_id}
        disabled={saving}
        placeholder="Cari kode atau uraian..."
        emptyMessage="Tidak ada cost center yang cocok. Tambahkan dulu di menu Cost Center."
      />

      <div className="grid gap-5 md:grid-cols-3">
        <TextField
          id="bank_name"
          label="Nama Bank"
          required
          value={values.bank_name}
          onChange={(value) => changeValue("bank_name", value)}
          error={errors.bank_name}
          disabled={saving}
          placeholder="Cth. BRI"
        />
        <TextField
          id="account_number"
          label="No. Rekening"
          required
          inputMode="numeric"
          value={values.account_number}
          // Angka saja; disimpan sebagai teks supaya 0 di depan tidak hilang.
          onChange={(value) => changeValue("account_number", value.replace(/\D/g, ""))}
          error={errors.account_number}
          disabled={saving}
          placeholder="Cth. 224501022580505"
        />
        <TextField
          id="account_holder"
          label="Atas Nama"
          required
          value={values.account_holder}
          onChange={(value) => changeValue("account_holder", value)}
          error={errors.account_holder}
          disabled={saving}
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <DateField
          id="effective_date"
          label="Berlaku Mulai"
          required
          value={values.effective_date}
          onChange={(value) => changeValue("effective_date", value)}
          error={errors.effective_date}
          disabled={saving}
          note="skema, cost center, dan rekening ini berlaku mulai tanggal ini."
        />
        <TextAreaField
          id="notes"
          label="Keterangan"
          value={values.notes}
          onChange={(value) => changeValue("notes", value)}
          error={errors.notes}
          disabled={saving}
          placeholder="Cth. Penyesuaian UMK 2026"
          note="opsional."
        />
      </div>
    </FormDialog>
  );
}
