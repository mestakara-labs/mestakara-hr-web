"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardPaste, LocateFixed, Maximize2 } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Field, FieldLabel } from "@mestakara/ui/field";
import { Input } from "@mestakara/ui/input";
import { toast } from "@mestakara/ui/sonner";
import { Spinner } from "@mestakara/ui/spinner";
import { Switch } from "@mestakara/ui/switch";

import { FilterChip } from "@/components/shared/FilterChip";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import { SearchMultiSelectField, SelectField, TextAreaField, TextField } from "@/components/shared/FormFields";
import { LocationMap } from "@/components/shared/map";
import { MapPickerDialog } from "@/components/shared/map/MapPickerDialog";
import type { MapPoint } from "@/components/shared/map/map-types";
import { useDeviceLocation } from "@/components/shared/map/useDeviceLocation";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useLoad } from "@/hooks/useLoad";
import { reguKerjaModule } from "@/features/regu-kerja";
import { subUnitModule } from "@/features/sub-unit";
import { COORDINATE_EXAMPLE, parseCoordinates } from "@/lib/coordinates";

import type { AttendanceLocationResource } from "../domain/attendance-location";
import { RADIUS_HINT, RADIUS_MAX, RADIUS_MIN, RADIUS_PRESETS } from "../domain/attendance-location-rules";
import { lokasiAbsenModule } from "../lokasi-absen.factory";
import { initialValues, toPayload, validateLokasiForm, type LokasiFormValues } from "./lokasi-form-values";
import { LOKASI_LIST_URL } from "./LokasiAbsenListPage";

/**
 * Form TAMBAH / EDIT LOKASI ABSEN (desain v2 "Lokasi Absen – Tambah / Edit"), satu kartu selebar halaman:
 *
 *   Nama Lokasi *                     | Subunit *
 *   Titik & Radius
 *     [tempel koordinat ...        ] [Terapkan] [⌖ Lokasi Saya]
 *     ┌ peta: klik / geser pin; lingkaran = radius ─────────── [⤢ Perbesar Peta] ┐
 *     Latitude * | Longitude * | Radius *          Radius Cepat (50 m)(100 m)(150 m)(200 m)(300 m)
 *   Regu Kerja yang Memakai Lokasi Ini
 *   Status [■] Aktif — lokasi nonaktif tidak dikirim ke aplikasi ...
 *   Keterangan
 *                                                   [Batal] [Simpan Lokasi]
 *
 * "Perbesar Peta" membuka pop up Atur Titik Lokasi di Peta (MapPickerDialog); titik yang dipilih di sana mengisi form.
 * Desain v2: penjelasan "Cara kerja pengecekan area" dan "Urutan kerja" di samping form dihapus.
 */
export function LokasiAbsenForm({ location }: { location?: AttendanceLocationResource }) {
  const router = useRouter();
  const isEdit = location !== undefined;
  const [values, setValues] = useState<LokasiFormValues>(() => initialValues(location));
  const [pasteText, setPasteText] = useState("");
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const device = useDeviceLocation();

  const subUnits = useLoad(() => subUnitModule.repository.list(), []);
  const workGroups = useLoad(() => reguKerjaModule.repository.list(), []);

  function change<K extends keyof LokasiFormValues>(key: K, value: LokasiFormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
  }

  function setPoint(point: MapPoint) {
    setPasteError(null);
    setValues((previous) => ({ ...previous, latitude: String(point.latitude), longitude: String(point.longitude) }));
  }

  function applyPaste() {
    const point = parseCoordinates(pasteText);
    if (!point) {
      setPasteError(`Format koordinat tidak dikenali. Contoh: ${COORDINATE_EXAMPLE}`);
      return;
    }
    setPoint(point);
    setPasteText("");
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
  const message = pasteError ?? device.error;

  return (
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
          label="Subunit"
          required
          value={values.sub_unit_id}
          onChange={(value) => change("sub_unit_id", value)}
          error={errors.sub_unit_id}
          disabled={saving || !subUnits.data}
          options={(subUnits.data ?? []).map((subUnit) => ({ value: subUnit.id, label: subUnit.name }))}
          note="membantu pencarian; lokasi tetap bisa dipakai regu dari subunit lain."
        />
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="typo-label-l text-fg-brand">Titik &amp; Radius</h2>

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
            placeholder={`Tempel koordinat (mis. ${COORDINATE_EXAMPLE}) lalu tekan Enter`}
            disabled={saving}
          />
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={applyPaste} disabled={saving || !pasteText.trim()}>
              <ClipboardPaste />
              Terapkan
            </Button>
            <Button type="button" variant="outline" onClick={() => device.locate(setPoint)} disabled={saving || device.locating}>
              {device.locating ? <Spinner /> : <LocateFixed />}
              Lokasi Saya
            </Button>
          </div>
        </div>
        {message && <p className="typo-body-s text-fg-danger">{message}</p>}

        <div className="relative">
          <LocationMap
            className="h-96"
            editable
            circles={
              hasPoint
                ? [{ id: "edit", latitude, longitude, radius_m: radius, label: radius ? `radius ${radius} m` : undefined }]
                : []
            }
            onPick={setPoint}
            ariaLabel="Peta pemilihan titik lokasi absen. Klik peta atau geser pin untuk memindahkan titik."
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="absolute right-3 bottom-3 z-10 bg-surface shadow-sm"
            onClick={() => setPickerOpen(true)}
            disabled={saving}
          >
            <Maximize2 />
            Perbesar Peta
          </Button>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <TextField
            id="latitude"
            label="Latitude"
            required
            value={values.latitude}
            onChange={(value) => change("latitude", value.replace(",", "."))}
            error={errors.latitude}
            disabled={saving}
            placeholder="-7.192815"
          />
          <TextField
            id="longitude"
            label="Longitude"
            required
            value={values.longitude}
            onChange={(value) => change("longitude", value.replace(",", "."))}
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
          <span className="typo-body-s text-fg-secondary">Radius Cepat</span>
          {RADIUS_PRESETS.map((preset) => (
            <FilterChip
              key={preset}
              active={values.radius_m === String(preset)}
              disabled={saving}
              onClick={() => change("radius_m", String(preset))}
            >
              {preset} m
            </FilterChip>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="typo-label-l text-fg-brand">Regu Kerja yang Memakai Lokasi Ini</h2>
        <SearchMultiSelectField
          id="work_group_ids"
          label="Regu Kerja"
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
      </section>

      <Field>
        <FieldLabel htmlFor="is_active">Status</FieldLabel>
        <div className="flex items-center gap-3">
          <Switch
            id="is_active"
            checked={values.is_active}
            onCheckedChange={(checked) => change("is_active", checked)}
            disabled={saving}
          />
          <span className="typo-body-m text-fg-secondary">
            {values.is_active ? "Aktif" : "Nonaktif"} — lokasi nonaktif tidak dikirim ke aplikasi dan tidak dipakai pengecekan
            area.
          </span>
        </div>
      </Field>

      <TextAreaField
        id="notes"
        label="Keterangan"
        value={values.notes}
        onChange={(value) => change("notes", value)}
        disabled={saving}
        placeholder="Cth. Titik kumpul pemetik pagi, dekat saung mandor."
      />

      <MapPickerDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        value={hasPoint ? { latitude, longitude, radius_m: radius || Number(RADIUS_PRESETS[2]) } : null}
        defaultRadius={Number(values.radius_m) || 150}
        radiusNote={RADIUS_HINT}
        radiusMin={RADIUS_MIN}
        radiusMax={RADIUS_MAX}
        onApply={(picked) =>
          setValues((previous) => ({
            ...previous,
            latitude: String(picked.latitude),
            longitude: String(picked.longitude),
            radius_m: String(picked.radius_m),
          }))
        }
      />
    </FormPageLayout>
  );
}
