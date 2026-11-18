/**
 * Pengganti backend LOKASI ABSEN (route handler src/app/api/attendance-locations/**).
 *
 *   GET/POST          /attendance-locations           daftar / tambah
 *   GET               /attendance-locations/summary   angka ringkasan
 *   GET/PUT/DELETE    /attendance-locations/{id}      detail / ubah / hapus (hanya yang belum pernah dipakai)
 */
import type {
  AttendanceLocationPayload,
  AttendanceLocationResource,
  AttendanceLocationSummary,
} from "@/features/lokasi-absen/domain/attendance-location";
import type { WorkGroupMobileStats } from "@/features/regu-kerja/domain/work-group";
import {
  isValidLatitude,
  isValidLongitude,
  RADIUS_MAX,
  RADIUS_MIN,
} from "@/features/lokasi-absen/domain/attendance-location-rules";

import { recordAuditLog, type AuditActor } from "../audit-log-mock";
import { failure, success, type MockResult } from "../mock-response";
import { createId, getStore } from "../organization-store";
import { getScheduleStore } from "../schedule-store";
import { getLocationStore, type LocationRecord } from "./location-store";

function toResource(location: LocationRecord): AttendanceLocationResource {
  const store = getLocationStore();
  const subUnit = getStore().subUnits.find((item) => item.id === location.sub_unit_id);
  const groups = getScheduleStore().workGroups;
  const workGroups = store.links
    .filter((link) => link.location_id === location.id)
    .map((link) => groups.find((group) => group.id === link.group_id))
    .filter((group) => group !== undefined)
    .map((group) => ({ id: group.id, name: group.name }));

  return {
    id: location.id,
    name: location.name,
    sub_unit: subUnit ? { id: subUnit.id, name: subUnit.name } : null,
    latitude: location.latitude,
    longitude: location.longitude,
    radius_m: location.radius_m,
    is_active: location.is_active,
    notes: location.notes,
    work_groups: workGroups,
    work_groups_count: workGroups.length,
  };
}

export function mockListLocations(): MockResult<AttendanceLocationResource[]> {
  const locations = [...getLocationStore().locations].sort(
    (a, b) => Number(b.is_active) - Number(a.is_active) || a.name.localeCompare(b.name),
  );
  return success("Daftar lokasi absen", locations.map(toResource));
}

export function mockGetLocation(id: string): MockResult<AttendanceLocationResource | null> {
  const location = getLocationStore().locations.find((item) => item.id === id);
  return location ? success("Detail lokasi absen", toResource(location)) : failure(404, "Lokasi absen tidak ditemukan.");
}

export function mockLocationSummary(): MockResult<AttendanceLocationSummary> {
  const store = getLocationStore();
  const groups = getScheduleStore().workGroups;
  const activeIds = new Set(store.locations.filter((item) => item.is_active).map((item) => item.id));
  const groupsWithLocation = new Set(store.links.filter((link) => activeIds.has(link.location_id)).map((link) => link.group_id));
  return success("Ringkasan lokasi absen", {
    active: activeIds.size,
    inactive: store.locations.length - activeIds.size,
    work_groups_with_location: groupsWithLocation.size,
    work_groups_total: groups.length,
    mobile_events_this_month: 6482,
    casual_employees: 322,
    outside_area: { count: 156, rate: 2.4 },
  });
}

function validate(payload: AttendanceLocationPayload, ignoreId?: string): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  const name = payload.name?.trim() ?? "";
  if (!name) errors.name = ["Nama lokasi wajib diisi."];
  else if (getLocationStore().locations.some((item) => item.id !== ignoreId && item.name.toLowerCase() === name.toLowerCase())) {
    errors.name = ["Nama lokasi sudah dipakai."];
  }
  if (!getStore().subUnits.some((item) => item.id === payload.sub_unit_id)) errors.sub_unit_id = ["Sub unit tidak ditemukan."];
  if (!isValidLatitude(payload.latitude)) errors.latitude = ["Latitude tidak valid."];
  if (!isValidLongitude(payload.longitude)) errors.longitude = ["Longitude tidak valid."];
  if (!Number.isInteger(payload.radius_m) || payload.radius_m < RADIUS_MIN || payload.radius_m > RADIUS_MAX) {
    errors.radius_m = [`Radius harus ${RADIUS_MIN}–${RADIUS_MAX} meter.`];
  }
  return errors;
}

function saveLinks(locationId: string, groupIds: string[]) {
  const store = getLocationStore();
  store.links = [
    ...store.links.filter((link) => link.location_id !== locationId),
    ...groupIds.map((groupId) => ({ group_id: groupId, location_id: locationId })),
  ];
}

export function mockCreateLocation(
  payload: AttendanceLocationPayload,
  actor: AuditActor,
): MockResult<AttendanceLocationResource | null> {
  const errors = validate(payload);
  if (Object.keys(errors).length > 0) return failure(422, "Isian lokasi belum benar.", errors);

  const location: LocationRecord = {
    id: createId("loc"),
    name: payload.name.trim(),
    sub_unit_id: payload.sub_unit_id,
    latitude: payload.latitude,
    longitude: payload.longitude,
    radius_m: payload.radius_m,
    is_active: payload.is_active,
    notes: payload.notes?.trim() || null,
    used: false,
  };
  getLocationStore().locations.push(location);
  saveLinks(location.id, payload.work_group_ids ?? []);
  recordAuditLog(actor, { action: "dibuat", entity_type: "lokasi-absen", entity_id: location.id, entity_label: location.name });
  return success("Lokasi absen berhasil ditambahkan", toResource(location), 201);
}

export function mockUpdateLocation(
  id: string,
  payload: AttendanceLocationPayload,
  actor: AuditActor,
): MockResult<AttendanceLocationResource | null> {
  const location = getLocationStore().locations.find((item) => item.id === id);
  if (!location) return failure(404, "Lokasi absen tidak ditemukan.");
  const errors = validate(payload, id);
  if (Object.keys(errors).length > 0) return failure(422, "Isian lokasi belum benar.", errors);

  Object.assign(location, {
    name: payload.name.trim(),
    sub_unit_id: payload.sub_unit_id,
    latitude: payload.latitude,
    longitude: payload.longitude,
    radius_m: payload.radius_m,
    is_active: payload.is_active,
    notes: payload.notes?.trim() || null,
  });
  saveLinks(location.id, payload.work_group_ids ?? []);
  recordAuditLog(actor, { action: "diubah", entity_type: "lokasi-absen", entity_id: location.id, entity_label: location.name });
  return success("Lokasi absen berhasil diperbarui", toResource(location));
}

export function mockDeleteLocation(id: string, actor: AuditActor): MockResult<null> {
  const store = getLocationStore();
  const location = store.locations.find((item) => item.id === id);
  if (!location) return failure(404, "Lokasi absen tidak ditemukan.");
  if (location.used) {
    return failure(422, "Lokasi ini sudah pernah dipakai absen, jadi tidak bisa dihapus. Nonaktifkan saja lewat Edit.");
  }
  store.locations = store.locations.filter((item) => item.id !== id);
  store.links = store.links.filter((link) => link.location_id !== id);
  recordAuditLog(actor, { action: "dihapus", entity_type: "lokasi-absen", entity_id: id, entity_label: location.name });
  return success("Lokasi absen berhasil dihapus", null);
}

/** Pengganti backend `GET /work-groups/{id}/mobile-stats`: angka contoh dari jumlah anggota regu. */
export function mockWorkGroupMobileStats(groupId: string): MockResult<WorkGroupMobileStats | null> {
  const { groupMembers } = getScheduleStore();
  const members = groupMembers.filter((member) => member.group_id === groupId && member.end_date === null);
  if (!getScheduleStore().workGroups.some((group) => group.id === groupId)) return failure(404, "Regu kerja tidak ditemukan.");
  const events = members.length * 42;
  const outside = Math.round(events * 0.022);
  return success("Statistik absen mobile regu", {
    events_count: events,
    outside_area_count: outside,
    outside_area_rate: events ? Math.round((outside / events) * 1000) / 10 : 0,
    casual_members: Math.max(0, members.length - 1),
    members_total: members.length,
    members_with_account: Math.max(0, members.length - 1),
  });
}
