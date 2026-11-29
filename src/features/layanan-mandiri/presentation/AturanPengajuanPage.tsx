"use client";

import { useState, type ReactNode } from "react";
import { Save } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { Checkbox } from "@mestakara/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@mestakara/ui/field";
import { Input } from "@mestakara/ui/input";
import { toast } from "@mestakara/ui/sonner";
import { Switch } from "@mestakara/ui/switch";

import { FieldNote } from "@/components/shared/FieldNote";
import { SelectField } from "@/components/shared/FormFields";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useLoad } from "@/hooks/useLoad";

import type { SelfServiceSettings } from "../domain/self-service";
import { SELF_SERVICE_STATUSES, validateSettings } from "../domain/self-service-rules";
import { layananMandiriModule } from "../layanan-mandiri.factory";

/**
 * Halaman ATURAN PENGAJUAN (desain figcraft "Aturan Pengajuan – Pengaturan"): batas waktu dan ketentuan yang
 * ditampilkan di aplikasi mobile dan diperiksa server.
 */
export function AturanPengajuanPage() {
  const { data, loading, error, reload } = useLoad(() => layananMandiriModule.repository.getSettings(), []);

  return (
    <>
      <PageHeader
        title="Aturan Pengajuan"
        description="Batas waktu dan ketentuan yang ditampilkan sebagai keterangan di aplikasi mobile dan diperiksa server."
      />
      {loading && <PageLoading label="Memuat aturan pengajuan..." />}
      {error && <PageError message={error} />}
      {data && <SettingsForm key={JSON.stringify(data)} initial={data} onSaved={reload} />}
    </>
  );
}

function SettingsForm({ initial, onSaved }: { initial: SelfServiceSettings; onSaved: () => void }) {
  const [values, setValues] = useState(initial);
  const { submit, saving, errors, formError } = useFormSubmit<SelfServiceSettings>({
    validate: validateSettings,
    onSubmit: async (form) => {
      await layananMandiriModule.repository.updateSettings(form);
      toast.success("Aturan pengajuan disimpan");
      onSaved();
    },
  });

  function number(key: keyof SelfServiceSettings, text: string) {
    setValues({ ...values, [key]: text === "" ? 0 : Number(text.replace(/\D/g, "")) });
  }

  function toggleStatus(status: string, checked: boolean) {
    const current = values.eligible_employment_statuses;
    setValues({
      ...values,
      eligible_employment_statuses: checked ? [...current, status] : current.filter((item) => item !== status),
    });
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit(values);
      }}
    >
      {formError && (
        <Alert variant="danger">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <Section title="Pengguna Layanan Mandiri" description="Status kepegawaian yang bisa memakai menu upah, lembur, izin & cuti di aplikasi.">
        <div className="flex flex-wrap gap-4">
          {SELF_SERVICE_STATUSES.map((status) => (
            <label key={status} className="flex items-center gap-2 typo-body-m">
              <Checkbox
                checked={values.eligible_employment_statuses.includes(status)}
                onCheckedChange={(checked) => toggleStatus(status, checked === true)}
                disabled={saving}
              />
              {status}
            </label>
          ))}
        </div>
        {errors.eligible_employment_statuses && <p className="typo-body-s text-fg-danger">{errors.eligible_employment_statuses}</p>}
        <FieldNote>Keputusan 18 Nov 2026: dibuka untuk Karyawan Casual dulu. Karyawan Casual tidak punya saldo cuti.</FieldNote>
      </Section>

      <Section title="Izin & Cuti">
        <div className="grid gap-5 md:grid-cols-2">
          <NumberField
            id="leave_min_notice_days"
            label="Batas minimal pengajuan cuti"
            suffix="hari sebelum"
            value={values.leave_min_notice_days}
            onChange={(text) => number("leave_min_notice_days", text)}
            error={errors.leave_min_notice_days}
            disabled={saving}
            note="aplikasi memberi peringatan bila kurang dari batas ini."
          />
          <NumberField
            id="attachment_max_mb"
            label="Ukuran lampiran maksimal"
            suffix="MB"
            value={values.attachment_max_mb}
            onChange={(text) => number("attachment_max_mb", text)}
            error={errors.attachment_max_mb}
            disabled={saving}
            note="PDF atau JPG; dikompres di HP sebelum diunggah."
          />
          <SelectField
            id="employee_cancel_rule"
            label="Pembatalan oleh karyawan"
            value={values.employee_cancel_rule}
            onChange={(rule) => setValues({ ...values, employee_cancel_rule: (rule || "while_pending") as SelfServiceSettings["employee_cancel_rule"] })}
            options={[
              { value: "while_pending", label: "Selama status masih menunggu" },
              { value: "never", label: "Tidak boleh dibatalkan" },
            ]}
            disabled={saving}
          />
        </div>
      </Section>

      <Section title="Lembur">
        <div className="grid gap-5 md:grid-cols-2">
          <NumberField
            id="overtime_record_max_days_after"
            label="Batas pencatatan lembur"
            suffix="hari setelah tanggal lembur"
            value={values.overtime_record_max_days_after}
            onChange={(text) => number("overtime_record_max_days_after", text)}
            error={errors.overtime_record_max_days_after}
            disabled={saving}
          />
          <NumberField
            id="overtime_min_start_after_shift_minutes"
            label="Jam mulai lembur paling cepat"
            suffix="menit setelah shift selesai"
            value={values.overtime_min_start_after_shift_minutes}
            onChange={(text) => setValues({ ...values, overtime_min_start_after_shift_minutes: text === "" ? null : Number(text.replace(/\D/g, "")) })}
            error={errors.overtime_min_start_after_shift_minutes}
            disabled={saving}
            note="kosongkan untuk mengikuti Pengaturan Lembur."
          />
        </div>
      </Section>

      <Section title="Persetujuan" description="Atasan dicari dari relasi jabatan (seluruh keturunan, naik satu level bila penugasan atasan berakhir), lalu diverifikasi Superadmin.">
        <div className="max-w-md">
          <NumberField
            id="supervisor_reminder_days"
            label="Ingatkan atasan bila belum memutuskan setelah"
            suffix="hari"
            value={values.supervisor_reminder_days}
            onChange={(text) => number("supervisor_reminder_days", text)}
            error={errors.supervisor_reminder_days}
            disabled={saving}
          />
        </div>
      </Section>

      <Section title="Slip Upah di Aplikasi">
        <Field orientation="horizontal">
          <Switch
            id="payslip_auto_publish"
            checked={values.payslip_auto_publish}
            onCheckedChange={(payslip_auto_publish) => setValues({ ...values, payslip_auto_publish })}
            disabled={saving}
          />
          <FieldLabel htmlFor="payslip_auto_publish">Terbitkan otomatis saat Daftar Upah periode dikunci</FieldLabel>
        </Field>
        <FieldNote>Slip hanya dapat dilihat pemilik slip. Periode draf tidak ditampilkan.</FieldNote>
        <Field orientation="horizontal">
          <Switch
            id="payslip_offline_allowed"
            checked={values.payslip_offline_allowed}
            onCheckedChange={(payslip_offline_allowed) => setValues({ ...values, payslip_offline_allowed })}
            disabled={saving}
          />
          <FieldLabel htmlFor="payslip_offline_allowed">Izinkan slip disimpan di HP untuk dilihat saat offline</FieldLabel>
        </Field>
        <FieldNote>Keputusan 18 Nov 2026: tidak diizinkan (data upah di HP berisiko terbaca orang lain).</FieldNote>
      </Section>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          <Save />
          {saving ? "Menyimpan..." : "Simpan Aturan"}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}

/** Isian angka dengan satuan di kanan, mis. [ 3 ] hari sebelum. */
function NumberField({
  id,
  label,
  suffix,
  value,
  onChange,
  error,
  disabled,
  note,
}: {
  id: string;
  label: string;
  suffix: string;
  value: number | null;
  onChange: (text: string) => void;
  error?: string;
  disabled?: boolean;
  note?: string;
}) {
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          inputMode="numeric"
          className="w-24 tabular-nums"
          value={value === null ? "" : String(value)}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          disabled={disabled}
        />
        <span className="typo-body-s text-fg-secondary">{suffix}</span>
      </div>
      {note && <FieldNote>{note}</FieldNote>}
      <FieldError>{error}</FieldError>
    </Field>
  );
}
