import type { FieldErrors } from "@/hooks/useFormSubmit";

import type { AttendanceLocationPayload, AttendanceLocationResource } from "../domain/attendance-location";
import { isValidLatitude, isValidLongitude, RADIUS_MAX, RADIUS_MIN } from "../domain/attendance-location-rules";

/** Isian form lokasi. Angka disimpan sebagai teks selama diketik, diubah ke angka saat dikirim. */
export interface LokasiFormValues {
  name: string;
  sub_unit_id: string;
  latitude: string;
  longitude: string;
  radius_m: string;
  is_active: boolean;
  notes: string;
  work_group_ids: string[];
}

export function initialValues(location?: AttendanceLocationResource): LokasiFormValues {
  return {
    name: location?.name ?? "",
    sub_unit_id: location?.sub_unit?.id ?? "",
    latitude: location ? String(location.latitude) : "",
    longitude: location ? String(location.longitude) : "",
    radius_m: location ? String(location.radius_m) : "150",
    is_active: location?.is_active ?? true,
    notes: location?.notes ?? "",
    work_group_ids: location?.work_groups.map((group) => group.id) ?? [],
  };
}

export function validateLokasiForm(values: LokasiFormValues): FieldErrors<LokasiFormValues> {
  const radius = Number(values.radius_m);
  return {
    name: values.name.trim() ? undefined : "Nama lokasi wajib diisi",
    sub_unit_id: values.sub_unit_id ? undefined : "Sub unit wajib dipilih",
    latitude: isValidLatitude(Number(values.latitude)) && values.latitude !== "" ? undefined : "Latitude tidak valid (−90 s.d. 90)",
    longitude:
      isValidLongitude(Number(values.longitude)) && values.longitude !== "" ? undefined : "Longitude tidak valid (−180 s.d. 180)",
    radius_m:
      Number.isInteger(radius) && radius >= RADIUS_MIN && radius <= RADIUS_MAX
        ? undefined
        : `Radius ${RADIUS_MIN}–${RADIUS_MAX} meter (bilangan bulat)`,
  };
}

export function toPayload(values: LokasiFormValues): AttendanceLocationPayload {
  return {
    name: values.name.trim(),
    sub_unit_id: values.sub_unit_id,
    latitude: Number(values.latitude),
    longitude: Number(values.longitude),
    radius_m: Number(values.radius_m),
    is_active: values.is_active,
    notes: values.notes.trim(),
    work_group_ids: values.work_group_ids,
  };
}
