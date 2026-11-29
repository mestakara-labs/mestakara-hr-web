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
  LocationReviewReason,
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

/** Ambang "Lokasi Perlu Ditinjau"; di backend berupa pengaturan (keputusan pemilik 23 Nov 2026). */
const REVIEW_THRESHOLDS = { outside_rate: 2, unused_days: 30, accuracy_m: 50 };

const DAY_MS = 24 * 60 * 60 * 1000;

/** Angka tetap (bukan acak) dari id lokasi, supaya data contoh sama setiap kali dimuat. */
function seedOf(id: string): number {
  return [...id].reduce((sum, char, index) => sum + char.charCodeAt(0) * (index + 1), 0);
}

/** Pemakaian lokasi bulan ini (contoh): lokasi belum dipakai / nonaktif tidak punya absen bulan ini. */
function usageOf(location: LocationRecord) {
  const seed = seedOf(location.id);
  const now = Date.now();
  if (!location.used) return { events: 0, outside: 0, rate: 0, accuracy: 0, distance: 0, lastUsedAt: null as string | null };
  if (!location.is_active) {
    return { events: 0, outside: 0, rate: 0, accuracy: 0, distance: 0, lastUsedAt: new Date(now - 40 * DAY_MS).toISOString() };
  }
  const events = 200 + (seed % 1100);
  const rate = (seed % 30) / 10; // 0–2,9%
  const outside = Math.round((events * rate) / 100);
  return {
    events,
    outside,
    rate: events ? Math.round((outside / events) * 1000) / 10 : 0,
    accuracy: 10 + (seed % 50),
    distance: 15 + (seed % 40),
    lastUsedAt: new Date(now - (seed % 3) * DAY_MS).toISOString(),
  };
}

/** Alasan lokasi AKTIF perlu ditinjau (lokasi nonaktif tidak perlu ditinjau). */
function reviewReasonsOf(location: LocationRecord, groupCount: number): LocationReviewReason[] {
  if (!location.is_active) return [];
  const usage = usageOf(location);
  const reasons: LocationReviewReason[] = [];
  if (usage.rate > REVIEW_THRESHOLDS.outside_rate) reasons.push("outside_over_threshold");
  const unusedSince = usage.lastUsedAt ? Date.now() - new Date(usage.lastUsedAt).getTime() : Infinity;
  if (unusedSince > REVIEW_THRESHOLDS.unused_days * DAY_MS) reasons.push("unused_30_days");
  if (groupCount === 0) reasons.push("without_group");
  if (usage.accuracy > REVIEW_THRESHOLDS.accuracy_m) reasons.push("low_accuracy");
  return reasons;
}

/** Contoh titik absen terbaru di sekitar lokasi (maks. 12), untuk pin di pop up peta. */
function recentEventsOf(location: LocationRecord) {
  const usage = usageOf(location);
  if (usage.events === 0) return [];
  const seed = seedOf(location.id);
  const metersPerDegree = 111_320;
  return Array.from({ length: 12 }, (_, index) => {
    const angle = ((seed + index * 137) % 360) * (Math.PI / 180);
    // Kebanyakan di dalam radius; setiap titik ke-5 sedikit di luar.
    const distance = index % 5 === 4 ? location.radius_m * 1.4 : location.radius_m * (0.15 + ((seed + index * 31) % 70) / 100);
    return {
      latitude: location.latitude + (Math.sin(angle) * distance) / metersPerDegree,
      longitude: location.longitude + (Math.cos(angle) * distance) / (metersPerDegree * Math.cos((location.latitude * Math.PI) / 180)),
      inside: distance <= location.radius_m,
    };
  });
}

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
    ...usageFields(location, workGroups.length),
  };
}

/** Isian desain v2 di setiap item lokasi. */
function usageFields(location: LocationRecord, groupCount: number) {
  const usage = usageOf(location);
  const reasons = reviewReasonsOf(location, groupCount);
  return {
    events_this_month: usage.events,
    outside_area_this_month: { count: usage.outside, rate: usage.rate },
    needs_review: reasons.length > 0,
    review_reasons: reasons,
    last_used_at: usage.lastUsedAt,
    updated_at: location.updated_at ?? null,
    updated_by: location.updated_by ?? null,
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
  return location
    ? success("Detail lokasi absen", { ...toResource(location), recent_events: recentEventsOf(location) })
    : failure(404, "Lokasi absen tidak ditemukan.");
}

export function mockLocationSummary(): MockResult<AttendanceLocationSummary> {
  const store = getLocationStore();
  const groups = getScheduleStore().workGroups;
  const activeIds = new Set(store.locations.filter((item) => item.is_active).map((item) => item.id));
  const groupsWithLocation = new Set(store.links.filter((link) => activeIds.has(link.location_id)).map((link) => link.group_id));
  const activeLocations = store.locations.filter((item) => item.is_active);
  const usages = activeLocations.map(usageOf);
  const inside = usages.reduce((sum, usage) => sum + usage.events - usage.outside, 0);
  const outside = usages.reduce((sum, usage) => sum + usage.outside, 0);
  const events = inside + outside;
  const weighted = (pick: (usage: (typeof usages)[number]) => number) =>
    events ? Math.round(usages.reduce((sum, usage) => sum + pick(usage) * usage.events, 0) / events) : 0;

  const { groupMembers } = getScheduleStore();
  const activeMembers = groupMembers.filter((member) => member.end_date === null);
  const covered = activeMembers.filter((member) => groupsWithLocation.has(member.group_id)).length;
  const activeLinks = store.links.filter((link) => activeIds.has(link.location_id)).length;

  const reasons = activeLocations.map((location) =>
    reviewReasonsOf(location, store.links.filter((link) => link.location_id === location.id).length),
  );
  const countReason = (reason: LocationReviewReason) => reasons.filter((items) => items.includes(reason)).length;

  const bySubUnit = new Map<string, number>();
  activeLocations.forEach((location) => bySubUnit.set(location.sub_unit_id, (bySubUnit.get(location.sub_unit_id) ?? 0) + 1));
  const subUnits = getStore().subUnits;

  return success("Ringkasan lokasi absen", {
    active: activeIds.size,
    inactive: store.locations.length - activeIds.size,
    work_groups_with_location: groupsWithLocation.size,
    work_groups_total: groups.length,
    mobile_events_this_month: events,
    casual_employees: 322,
    outside_area: { count: outside, rate: events ? Math.round((outside / events) * 1000) / 10 : 0 },
    by_sub_unit: [...bySubUnit]
      .map(([id, active]) => ({ id, name: subUnits.find((item) => item.id === id)?.name ?? "-", active }))
      .sort((a, b) => b.active - a.active),
    work_groups: {
      without_location: groups.length - groupsWithLocation.size,
      employees_covered: covered,
      employees_uncovered: activeMembers.length - covered,
      avg_locations_per_group: groupsWithLocation.size ? Math.round((activeLinks / groupsWithLocation.size) * 10) / 10 : 0,
    },
    area: {
      inside,
      outside,
      inside_rate: events ? Math.round((inside / events) * 1000) / 10 : 0,
      avg_accuracy_m: weighted((usage) => usage.accuracy),
      avg_distance_m: weighted((usage) => usage.distance),
    },
    needs_review: {
      total: reasons.filter((items) => items.length > 0).length,
      outside_over_threshold: countReason("outside_over_threshold"),
      unused_30_days: countReason("unused_30_days"),
      without_group: countReason("without_group"),
      low_accuracy: countReason("low_accuracy"),
    },
    review_thresholds: REVIEW_THRESHOLDS,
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
    updated_at: new Date().toISOString(),
    updated_by: actor.name,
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
    updated_at: new Date().toISOString(),
    updated_by: actor.name,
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
    return failure(422, "Lokasi ini sudah pernah dipakai absen, jadi tidak bisa dihapus. Nonaktifkan saja.");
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
