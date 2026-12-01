"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, CircleCheck, Info, Save, TriangleAlert, UserRound } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@mestakara/ui/card";
import { toast } from "@mestakara/ui/sonner";

import { BulkConfirmDialog } from "@/components/shared/BulkConfirmDialog";
import { FileUploadField } from "@/components/shared/FileUploadField";
import { DateField, SearchSelectField, SelectField, TextAreaField, TextField } from "@/components/shared/FormFields";
import { InfoPanel, InfoRow } from "@/components/shared/InfoPanel";
import { reguKerjaModule } from "@/features/regu-kerja";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, toDateText } from "@/lib/date";
import { MANUAL_PROOF_RULE } from "@/lib/file-rules";
import { ApiError } from "@/lib/http-client";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import type { ClockType, EmployeeManualPayload, LocationMode } from "../../domain/manual-attendance";
import {
  BLOCK_REASON_LABEL,
  CLOCK_TYPE_OPTIONS,
  clockNote,
  needsClockIn,
  needsClockOut,
  reasonError,
} from "../../domain/manual-attendance-rules";
import { rekapHadirModule } from "../../rekap-hadir.factory";
import { RadioRow, ReasonField, shiftLabel, TimeField } from "./ManualFormParts";

type Errors = Partial<Record<keyof EmployeeManualPayload, string>>;

const LOCATION_MODE_OPTIONS: { value: LocationMode; label: string }[] = [
  { value: "work_location", label: "Di Lokasi Kerja" },
  { value: "field_duty", label: "Dinas Luar" },
];

/** Periksa isian sebelum dialog konfirmasi. Kosong = siap disimpan. */
function validate(values: EmployeeManualPayload): Errors {
  const errors: Errors = {};
  if (!values.employee_id) errors.employee_id = "Karyawan wajib dipilih";
  if (!values.date) errors.date = "Tanggal wajib diisi";
  if (needsClockIn(values.clock_type) && !values.clock_in) errors.clock_in = "Jam masuk wajib diisi";
  if (needsClockOut(values.clock_type) && !values.clock_out) errors.clock_out = "Jam pulang wajib diisi";
  if (values.location_mode === "work_location" && !values.location_id) errors.location_id = "Lokasi absen wajib dipilih";
  if (values.location_mode === "field_duty" && !values.field_duty_place.trim()) errors.field_duty_place = "Tempat dinas luar wajib diisi";
  const reason = reasonError(values.reason);
  if (reason) errors.reason = reason;
  return errors;
}

/**
 * Tab PER KARYAWAN di Tambah Absen Karyawan (desain v2):
 *
 *   ┌ Karyawan ───────────────────────────────────┐   ┌ Ringkasan ─────────────┐
 *   │ [Siti Rahmawati · NIK ... ▾]                 │   │ Karyawan, Tanggal, ... │
 *   │ Jabatan | Subunit | Regu | Atasan Langsung   │   │ Tanda: [Manual]        │
 *   │ Waktu Absen: Tanggal | Jadwal Hari Itu       │   ├ Absen di Tanggal Ini ──┤
 *   │ Jenis Absen ( ) Masuk dan Pulang ...         │   ├ Aturan ────────────────┤
 *   │ Jam Masuk | Jam Pulang (+ keterangan)        │   └────────────────────────┘
 *   │ Lokasi ( ) Di Lokasi Kerja ( ) Dinas Luar    │
 *   │ Alasan & Bukti: alasan, lampiran, catatan    │
 *   │                            [Batal] [Simpan]  │
 *   └──────────────────────────────────────────────┘
 *
 * Simpan -> dialog "Simpan 1 absen manual?" -> toast -> kembali ke `backHref`.
 * `initial` = isian awal dari tombol Koreksi Manual (karyawan & tanggal).
 */
export function PerKaryawanForm({ backHref, initial }: { backHref: string; initial?: { employee_id?: string; date?: string } }) {
  const router = useRouter();
  const [values, setValues] = useState<EmployeeManualPayload>({
    mode: "employee",
    employee_id: initial?.employee_id ?? "",
    date: initial?.date ?? toDateText(new Date()),
    clock_type: "in_out",
    clock_in: "",
    clock_out: "",
    location_mode: "work_location",
    location_id: "",
    field_duty_place: "",
    reason: "",
    note: "",
    attachment: null,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  const groups = useLoad(() => reguKerjaModule.repository.list(), []);
  const context = useLoad(
    () => (values.employee_id && values.date ? rekapHadirModule.manualRepository.context(values.employee_id, values.date) : Promise.resolve(null)),
    [values.employee_id, values.date],
  );
  const info = context.data;

  // Kandidat = anggota aktif semua regu (Admin Sub Unit: server hanya mengirim regu subunitnya).
  const candidates = (groups.data ?? []).flatMap((group) =>
    group.members
      .filter((member) => member.is_active)
      .map((member) => ({
        value: member.employee.id,
        label: member.employee.name,
        hint: [member.employee.nik ? `NIK ${member.employee.nik}` : null, group.name].filter(Boolean).join(" · "),
      })),
  );
  const uniqueCandidates = candidates.filter((item, index) => candidates.findIndex((other) => other.value === item.value) === index);

  function change<K extends keyof EmployeeManualPayload>(key: K, value: EmployeeManualPayload[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  }

  function askConfirm() {
    const found = validate(values);
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    setConfirming(true);
  }

  async function save() {
    setSaving(true);
    try {
      const response = await rekapHadirModule.manualRepository.create(values);
      if (response.data.created.length > 0) {
        toast.success("1 absen manual disimpan", { description: `${info?.employee.name ?? "Karyawan"} · ${formatDate(values.date)}` });
        router.push(backHref);
      } else {
        const skipped = response.data.skipped[0]?.reason as keyof typeof BLOCK_REASON_LABEL | undefined;
        toast.warning("Absen tidak disimpan", { description: (skipped && BLOCK_REASON_LABEL[skipped]) ?? response.data.failed[0]?.message });
        setConfirming(false);
      }
    } catch (error) {
      if (error instanceof ApiError && error.errors) {
        setErrors(Object.fromEntries(Object.entries(error.errors).map(([key, messages]) => [key, messages[0]])) as Errors);
      }
      toast.error("Absen manual gagal disimpan", { description: error instanceof ApiError ? error.message : "Terjadi kesalahan." });
      setConfirming(false);
    } finally {
      setSaving(false);
    }
  }

  const shift = info?.shift ?? null;
  const blocked = info?.blocked_reason ?? null;
  const inNote = clockNote(values.clock_in, shift, "in");
  const outNote = clockNote(values.clock_out, shift, "out");
  const locationName =
    values.location_mode === "field_duty"
      ? values.field_duty_place
      : info?.work_group_locations.find((location) => location.id === values.location_id)?.name;

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_22rem]">
      <Card>
        <CardContent className="flex flex-col gap-6">
          <section className="flex flex-col gap-4">
            <h2 className="typo-label-l text-fg-brand">Karyawan</h2>
            <SearchSelectField
              id="employee_id"
              label="Karyawan"
              required
              value={values.employee_id}
              onChange={(value) => change("employee_id", value)}
              options={uniqueCandidates}
              emptyMessage="Karyawan tidak ditemukan."
              placeholder="Cari nama karyawan..."
              error={errors.employee_id}
              disabled={saving || !groups.data}
              note="hanya anggota regu kerja (punya jadwal). Admin Subunit hanya melihat karyawan subunitnya."
            />
            {info && (
              <dl className="grid gap-3 rounded-lg bg-subtle p-4 sm:grid-cols-4">
                {[
                  ["Jabatan", formatOptionalPositionTitle(info.employee.position_title, info.employee.position_description)],
                  ["Subunit", info.employee.sub_unit?.name],
                  ["Regu", info.employee.work_group_name],
                  ["Atasan Langsung", info.employee.supervisor_name],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="typo-body-s text-fg-tertiary">{label}</dt>
                    <dd className="typo-body-m text-fg-link">{value || "-"}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section className="flex flex-col gap-4 border-t border-border pt-6">
            <h2 className="typo-label-l text-fg-brand">Waktu Absen</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <DateField id="date" label="Tanggal" required value={values.date} onChange={(value) => change("date", value)} disableFuture error={errors.date} disabled={saving} />
              <TextField id="shift" label="Jadwal Hari Itu" value={shiftLabel(shift)} onChange={() => undefined} disabled note="dari jadwal regu; dipakai untuk menghitung keterangan." />
            </div>
            <RadioRow<ClockType> id="clock_type" label="Jenis Absen" value={values.clock_type} options={CLOCK_TYPE_OPTIONS} onChange={(value) => change("clock_type", value)} disabled={saving} />
            <div className="grid gap-4 md:grid-cols-2">
              {needsClockIn(values.clock_type) && (
                <TimeField id="clock_in" label="Jam Masuk" value={values.clock_in} onChange={(value) => change("clock_in", value)} shift={shift} kind="in" error={errors.clock_in} disabled={saving} />
              )}
              {needsClockOut(values.clock_type) && (
                <TimeField id="clock_out" label="Jam Pulang" value={values.clock_out} onChange={(value) => change("clock_out", value)} shift={shift} kind="out" error={errors.clock_out} disabled={saving} />
              )}
            </div>
          </section>

          <section className="flex flex-col gap-4 border-t border-border pt-6">
            <h2 className="typo-label-l text-fg-brand">Lokasi</h2>
            <RadioRow<LocationMode> id="location_mode" label="Lokasi Absen" value={values.location_mode} options={LOCATION_MODE_OPTIONS} onChange={(value) => change("location_mode", value)} disabled={saving} />
            {values.location_mode === "work_location" ? (
              <SelectField
                id="location_id"
                label="Lokasi Absen"
                required
                value={values.location_id}
                onChange={(value) => change("location_id", value)}
                options={(info?.work_group_locations ?? []).map((location) => ({ value: location.id, label: location.name }))}
                emptyLabel={info ? "Pilih lokasi" : "Pilih karyawan dulu"}
                error={errors.location_id}
                disabled={saving || !info}
                note="pilihan dari lokasi absen regu karyawan. Absen manual tidak memakai GPS, jadi jaraknya tidak dicek."
              />
            ) : (
              <TextField id="field_duty_place" label="Tempat Dinas Luar" required value={values.field_duty_place} onChange={(value) => change("field_duty_place", value)} error={errors.field_duty_place} disabled={saving} placeholder="Cth. Dinas Pariwisata Prov. Jabar, Bandung" />
            )}
          </section>

          <section className="flex flex-col gap-4 border-t border-border pt-6">
            <h2 className="typo-label-l text-fg-brand">Alasan dan Bukti</h2>
            <ReasonField id="reason" value={values.reason} onChange={(value) => change("reason", value)} error={errors.reason} disabled={saving} />
            <div className="flex flex-col gap-2">
              <span className="typo-label-m text-fg-heading">Lampiran Bukti</span>
              <FileUploadField id="attachment" rule={MANUAL_PROOF_RULE} file={values.attachment} onChange={(file) => change("attachment", file)} disabled={saving} />
            </div>
            <TextAreaField id="note" label="Catatan" value={values.note} onChange={(value) => change("note", value)} disabled={saving} placeholder="Opsional. Cth. Hadir dipastikan mandor regu." />
          </section>

          <div className="flex justify-end gap-2 border-t border-border pt-5">
            <Button variant="outline" onClick={() => router.push(backHref)} disabled={saving}>
              Batal
            </Button>
            <Button onClick={askConfirm} disabled={saving || blocked !== null}>
              <Save />
              Simpan Absen
            </Button>
          </div>
        </CardContent>
      </Card>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-4">
        <Card>
          <CardHeader>
            <CardTitle>Ringkasan</CardTitle>
          </CardHeader>
          <CardContent>
            <InfoPanel>
              <InfoRow label="Karyawan">{info?.employee.name}</InfoRow>
              <InfoRow label="Tanggal">{values.date ? formatDate(values.date) : ""}</InfoRow>
              {needsClockIn(values.clock_type) && <InfoRow label="Masuk">{values.clock_in ? `${values.clock_in.replace(":", ".")}${inNote ? ` · ${inNote.label}` : ""}` : ""}</InfoRow>}
              {needsClockOut(values.clock_type) && <InfoRow label="Pulang">{values.clock_out ? `${values.clock_out.replace(":", ".")}${outNote ? ` · ${outNote.label}` : ""}` : ""}</InfoRow>}
              <InfoRow label="Lokasi">{locationName}</InfoRow>
              <InfoRow label="Tanda">
                <Badge variant="premium" dot={false}>
                  Manual
                </Badge>
              </InfoRow>
            </InfoPanel>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Absen di Tanggal Ini</CardTitle>
          </CardHeader>
          <CardContent className="typo-body-s">
            {!info ? (
              <p className="text-fg-tertiary">Pilih karyawan dan tanggal.</p>
            ) : blocked ? (
              <p className="flex items-start gap-2 text-fg-danger">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                {BLOCK_REASON_LABEL[blocked]}. Absen manual tidak bisa disimpan.
              </p>
            ) : info.existing ? (
              <p className="flex items-start gap-2 text-fg-secondary">
                <CalendarCheck className="mt-0.5 size-4 shrink-0 text-fg-info" />
                Sudah ada absen: masuk {info.existing.clock_in?.replace(":", ".") ?? "-"}, pulang {info.existing.clock_out?.replace(":", ".") ?? "-"}. Jam yang sudah ada tidak ditimpa.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-fg-secondary">
                <CircleCheck className="mt-0.5 size-4 shrink-0 text-fg-success" />
                Belum ada absen dari aplikasi. Absen manual akan menjadi absen hari ini.
              </p>
            )}
          </CardContent>
        </Card>
        <div className="flex items-start gap-2.5 rounded-xl bg-info-subtle p-4 typo-body-s text-fg-heading">
          <Info className="mt-0.5 size-4 shrink-0 text-fg-info" />
          <div>
            <p className="typo-label-m">Aturan</p>
            Absen manual tidak bisa dicatat untuk periode upah yang sudah dikunci. Atasan juga bisa mengabsenkan bawahan langsung dari
            aplikasi mobile (tanda Oleh Atasan).
          </div>
        </div>
      </aside>

      <BulkConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        busy={saving}
        icon={UserRound}
        title="Simpan 1 absen manual?"
        description="Absen ini ditandai Manual di Rekap Daftar Hadir dan tercatat di Log Audit."
        stats={[
          { value: 1, label: "Karyawan" },
          { value: values.date ? formatDate(values.date) : "-", label: "Tanggal" },
          { value: shift ? shift.code : "-", label: "Shift" },
        ]}
        details={
          <div className="flex items-center justify-between gap-3 px-3 py-2 typo-body-s">
            <span className="text-fg-link">{info?.employee.name ?? "-"}</span>
            <span className="text-fg-secondary">
              {[needsClockIn(values.clock_type) && values.clock_in, needsClockOut(values.clock_type) && values.clock_out].filter(Boolean).join(" – ")}
              {locationName ? ` · ${locationName}` : ""}
            </span>
          </div>
        }
        impacts={[{ icon: CalendarCheck, text: "Kehadiran hari itu terisi kode K dan ikut dihitung di Daftar Upah." }]}
        confirmLabel="Simpan Absen"
        confirmIcon={Save}
        onConfirm={save}
      />
    </div>
  );
}
