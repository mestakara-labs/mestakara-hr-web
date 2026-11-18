"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LocateFixed } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import { Field, FieldLabel } from "@mestakara/ui/field";
import { Input } from "@mestakara/ui/input";
import { toast } from "@mestakara/ui/sonner";
import { Switch } from "@mestakara/ui/switch";
import { cn } from "cn";

import { FieldNote } from "@/components/shared/FieldNote";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import { SearchMultiSelectField, SelectField, TextAreaField, TextField } from "@/components/shared/FormFields";
import { LocationMap } from "@/components/shared/map";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useLoad } from "@/hooks/useLoad";
import { reguKerjaModule } from "@/features/regu-kerja";
import { subUnitModule } from "@/features/sub-unit";

import type { AttendanceLocationResource } from "../domain/attendance-location";
import { parseCoordinates, RADIUS_HINT, RADIUS_PRESETS } from "../domain/attendance-location-rules";
import { lokasiAbsenModule } from "../lokasi-absen.factory";
import { initialValues, toPayload, validateLokasiForm, type LokasiFormValues } from "./lokasi-form-values";
import { LOKASI_LIST_URL } from "./LokasiAbsenListPage";

/**
 * Form TAMBAH / UBAH LOKASI ABSEN (desain figcraft "Lokasi Absen – Tambah/Edit"):
 *
 *   Nama Lokasi | Sub Unit
 *   Titik & Radius: [tempel koordinat ...] [Lokasi Saya]
 *                   ┌ peta: klik / geser pin; lingkaran = radius ┐
 *                   Latitude | Longitude | Radius   [50 m][100 m][150 m][200 m][300 m]
 *   Regu Kerja yang memakai lokasi ini (opsional)
 *   [■] Aktif     Keterangan
 *
 * Di samping: penjelasan cara pengecekan area dan urutan kerja Admin SDM.
 */
export function LokasiAbsenForm({ location }: { location?: AttendanceLocationResource }) {
  const router = useRouter();
  const isEdit = location !== undefined;
  const [values, setValues] = useState<LokasiFormValues>(() => initialValues(location));
  const [pasteText, setPasteText] = useState("");
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const subUnits = useLoad(() => subUnitModule.repository.list(), []);
  const workGroups = useLoad(() => reguKerjaModule.repository.list(), []);

  function change<K extends keyof LokasiFormValues>(key: K, value: LokasiFormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
  }

  function setPoint(latitude: number, longitude: number) {
    setValues((previous) => ({ ...previous, latitude: String(latitude), longitude: String(longitude) }));
  }

  function applyPaste() {
    const point = parseCoordinates(pasteText);
    if (!point) {
      setPasteError("Format koordinat tidak dikenali. Contoh: -7.1928, 107.5401");
      return;
    }
    setPasteError(null);
    setPoint(point.latitude, point.longitude);
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setPasteError("Browser ini tidak mendukung lokasi.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        setPasteError(null);
        setPoint(Number(position.coords.latitude.toFixed(6)), Number(position.coords.longitude.toFixed(6)));
      },
      () => {
        setLocating(false);
        setPasteError("Lokasi perangkat tidak bisa dibaca. Izinkan akses lokasi di browser, atau tempel koordinat.");
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  const { submit, saving, errors, formError } = useFormSubmit<LokasiFormValues>({
    validate: validateLokasiForm,
    onSubmit: async (form) => {
      const payload = toPayload(form);
      if (isEdit) {
        await lokasiAbsenModule.repository.update(location.id, payload);
        toast.success(`Lokasi "${payload.name}" berhasil diperbarui`);
      } else {
        await lokasiAbsenModule.repository.create(payload);
        toast.success(`Lokasi "${payload.name}" berhasil ditambahkan`);
      }
      router.push(LOKASI_LIST_URL);
    },
  });

  const latitude = Number(values.latitude);
  const longitude = Number(values.longitude);
  const hasPoint = values.latitude !== "" && values.longitude !== "" && Number.isFinite(latitude) && Number.isFinite(longitude);
  const radius = Number(values.radius_m) || 0;

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_20rem]">
      <FormPageLayout
        title={isEdit ? "Edit Lokasi Absen" : "Tambah Lokasi Absen"}
        description="Tentukan titik dan radius. Koordinat dipilih lewat peta; radius tampil sebagai lingkaran."
        backHref={LOKASI_LIST_URL}
        formError={formError}
        saving={saving}
        submitLabel={isEdit ? "Simpan Perubahan" : "Simpan Lokasi"}
        onSubmit={() => submit(values)}
      >
        <div className="grid gap-5 md:grid-cols-2">
          <TextField
            id="name"
            label="Nama Lokasi"
            required
            value={values.name}
            onChange={(value) => change("name", value)}
            error={errors.name}
            disabled={saving}
            placeholder="Cth. Kebun Kertamanah – Blok Teh 12"
          />
          <SelectField
            id="sub_unit_id"
            label="Sub Unit"
            required
            value={values.sub_unit_id}
            onChange={(value) => change("sub_unit_id", value)}
            error={errors.sub_unit_id}
            disabled={saving || !subUnits.data}
            options={(subUnits.data ?? []).map((subUnit) => ({ value: subUnit.id, label: subUnit.name }))}
            note="membantu pencarian; lokasi tetap bisa dipakai regu dari sub unit lain."
          />
        </div>

        <fieldset className="flex flex-col gap-4 rounded-lg border border-border p-4">
          <legend className="px-1 typo-label-l text-fg-heading">Titik & Radius</legend>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              aria-label="Tempel koordinat"
              value={pasteText}
              onChange={(event) => setPasteText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  applyPaste();
                }
              }}
              placeholder="Tempel koordinat (mis. -7.1928, 107.5401) lalu tekan Enter"
              disabled={saving}
            />
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={applyPaste} disabled={saving || !pasteText.trim()}>
                Pakai
              </Button>
              <Button type="button" variant="outline" onClick={useMyLocation} disabled={saving || locating}>
                <LocateFixed />
                {locating ? "Mencari..." : "Lokasi Saya"}
              </Button>
            </div>
          </div>
          {pasteError && <p className="typo-body-s text-fg-danger">{pasteError}</p>}

          <LocationMap
            className="h-96"
            editable
            circles={
              hasPoint
                ? [{ id: "edit", latitude, longitude, radius_m: radius, label: radius ? `radius ${radius} m` : undefined }]
                : []
            }
            onPick={(point) => setPoint(point.latitude, point.longitude)}
            ariaLabel="Peta pemilihan titik lokasi absen. Klik peta atau geser pin untuk memindahkan titik."
          />
          <FieldNote>Klik peta atau geser pin untuk memindahkan titik. Pilih &quot;Satelit&quot; untuk melihat blok kebun.</FieldNote>

          <div className="grid gap-5 md:grid-cols-3">
            <TextField
              id="latitude"
              label="Latitude"
              required
              value={values.latitude}
              onChange={(value) => change("latitude", value)}
              error={errors.latitude}
              disabled={saving}
              placeholder="-7.192815"
            />
            <TextField
              id="longitude"
              label="Longitude"
              required
              value={values.longitude}
              onChange={(value) => change("longitude", value)}
              error={errors.longitude}
              disabled={saving}
              placeholder="107.540122"
            />
            <TextField
              id="radius_m"
              label="Radius (meter)"
              required
              value={values.radius_m}
              onChange={(value) => change("radius_m", value.replace(/\D/g, ""))}
              error={errors.radius_m}
              disabled={saving}
              note={RADIUS_HINT}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="typo-body-s text-fg-secondary">Radius cepat</span>
            {RADIUS_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={saving}
                onClick={() => change("radius_m", String(preset))}
                className={cn(
                  "rounded-full border px-3 py-1 typo-label-s",
                  values.radius_m === String(preset)
                    ? "border-brand bg-brand-subtle text-fg-brand"
                    : "border-border text-fg-secondary hover:bg-subtle",
                )}
              >
                {preset} m
              </button>
            ))}
          </div>
        </fieldset>

        <SearchMultiSelectField
          id="work_group_ids"
          label="Regu Kerja yang Memakai Lokasi Ini"
          value={values.work_group_ids}
          onChange={(value) => change("work_group_ids", value)}
          disabled={saving || !workGroups.data}
          options={(workGroups.data ?? []).map((group) => ({
            value: group.id,
            label: group.name,
            hint: group.sub_unit.name,
          }))}
          placeholder="Pilih regu..."
          emptyMessage="Regu tidak ditemukan."
          note="opsional di sini; bisa juga diatur dari halaman Regu Kerja."
        />

        <Field orientation="horizontal">
          <Switch
            id="is_active"
            checked={values.is_active}
            onCheckedChange={(checked) => change("is_active", checked)}
            disabled={saving}
          />
          <FieldLabel htmlFor="is_active">Lokasi aktif</FieldLabel>
        </Field>
        <FieldNote>Lokasi nonaktif tidak dikirim ke aplikasi dan tidak dipakai pengecekan area.</FieldNote>

        <TextAreaField
          id="notes"
          label="Keterangan"
          value={values.notes}
          onChange={(value) => change("notes", value)}
          disabled={saving}
          placeholder="Cth. Titik kumpul pemetik pagi, dekat saung mandor."
        />
      </FormPageLayout>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-4">
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
          <h2 className="typo-label-l text-fg-heading">Cara kerja pengecekan area</h2>
          <p className="typo-body-s text-fg-secondary">
            Absen mandiri valid bila (jarak ke lokasi − akurasi GPS) ≤ radius, untuk salah satu lokasi regu karyawan.
          </p>
          <div className="rounded-lg bg-subtle p-3 typo-body-s text-fg-secondary">
            <p className="typo-label-m text-fg-primary">Contoh</p>
            Radius 100 m, jarak terukur 120 m, akurasi 30 m → jarak efektif 90 m → di dalam area.
          </div>
          <Alert variant="warning">
            <AlertDescription>Absen di luar area tetap diterima, tetapi ditandai dan muncul di menu Absen Bertanda.</AlertDescription>
          </Alert>
        </div>
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
          <h2 className="typo-label-l text-fg-heading">Urutan kerja Admin SDM</h2>
          <ol className="flex flex-col gap-2 typo-body-s text-fg-secondary">
            {["Buat lokasi absen", "Buat regu kerja", "Pilih karyawan sebagai anggota", "Pilih lokasi absen untuk regu"].map(
              (step, index) => (
                <li key={step} className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full typo-label-s",
                      index === 0 ? "bg-brand text-fg-on-brand" : "bg-muted text-fg-secondary",
                    )}
                  >
                    {index + 1}
                  </span>
                  {step}
                </li>
              ),
            )}
          </ol>
        </div>
      </aside>
    </div>
  );
}
