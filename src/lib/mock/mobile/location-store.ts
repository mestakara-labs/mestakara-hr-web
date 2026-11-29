/**
 * DATA CONTOH (MOCK) LOKASI ABSEN + pasangan lokasi ↔ regu. Pengganti backend selama AUTH_MOCK=true.
 * Disimpan di globalThis supaya tidak ter-reset saat file dimuat ulang (kembali ke awal saat server Next restart).
 */
import { SUB_UNIT_IDS } from "../organization/placements";
import { getScheduleStore } from "../schedule-store";

export interface LocationRecord {
  id: string;
  name: string;
  sub_unit_id: string;
  latitude: number;
  longitude: number;
  radius_m: number;
  is_active: boolean;
  notes: string | null;
  /** Sudah pernah dipakai absen (tidak boleh dihapus) */
  used: boolean;
  /** Kapan & oleh siapa terakhir diubah (kosong = data awal) */
  updated_at?: string;
  updated_by?: string;
}

interface LocationStore {
  locations: LocationRecord[];
  /** Pasangan regu ↔ lokasi */
  links: { group_id: string; location_id: string }[];
}

const globalForMock = globalThis as typeof globalThis & { mockLocationStore?: LocationStore };

const SEED: LocationRecord[] = [
  {
    id: "loc-glamping-gm",
    name: "Glamping Gunung Mas",
    sub_unit_id: SUB_UNIT_IDS.gunungMas,
    latitude: -6.7018,
    longitude: 106.9753,
    radius_m: 150,
    is_active: true,
    notes: "Area resepsionis glamping",
    used: true,
  },
  {
    id: "loc-gerbang-gm",
    name: "Gerbang Utama Gunung Mas",
    sub_unit_id: SUB_UNIT_IDS.gunungMas,
    latitude: -6.7034,
    longitude: 106.9721,
    radius_m: 100,
    is_active: true,
    notes: "Pos tiket",
    used: true,
  },
  {
    id: "loc-kantor-induk",
    name: "Kantor Induk Agrowisata",
    sub_unit_id: SUB_UNIT_IDS.kantorInduk,
    latitude: -6.9175,
    longitude: 107.6191,
    radius_m: 80,
    is_active: true,
    notes: "Gedung administrasi",
    used: true,
  },
  {
    id: "loc-rancabali",
    name: "Rancabali – Kebun Teh Rancabali",
    sub_unit_id: SUB_UNIT_IDS.rancabali,
    latitude: -7.1586,
    longitude: 107.3791,
    radius_m: 200,
    is_active: true,
    notes: "Area wisata petik teh",
    used: false,
  },
  {
    id: "loc-malabar-gudang",
    name: "Malabar – Gudang Lama",
    sub_unit_id: SUB_UNIT_IDS.malabar,
    latitude: -7.2183,
    longitude: 107.6178,
    radius_m: 100,
    is_active: false,
    notes: "Tidak dipakai sejak Okt 2026",
    used: true,
  },
];

export function getLocationStore(): LocationStore {
  if (!globalForMock.mockLocationStore) {
    // Regu Gunung Mas memakai dua lokasi Gunung Mas; regu Kantor Induk memakai lokasi kantor.
    const groups = getScheduleStore().workGroups;
    const links = groups.flatMap((group) => {
      if (group.sub_unit_id === SUB_UNIT_IDS.gunungMas) {
        return [
          { group_id: group.id, location_id: "loc-glamping-gm" },
          { group_id: group.id, location_id: "loc-gerbang-gm" },
        ];
      }
      if (group.sub_unit_id === SUB_UNIT_IDS.kantorInduk) return [{ group_id: group.id, location_id: "loc-kantor-induk" }];
      return [];
    });
    globalForMock.mockLocationStore = { locations: structuredClone(SEED), links };
  }
  return globalForMock.mockLocationStore;
}

/** Lokasi milik satu regu (untuk resource regu). */
export function locationsOfGroup(groupId: string) {
  const store = getLocationStore();
  const ids = store.links.filter((link) => link.group_id === groupId).map((link) => link.location_id);
  return store.locations
    .filter((location) => ids.includes(location.id))
    .map(({ id, name, latitude, longitude, radius_m, is_active }) => ({ id, name, latitude, longitude, radius_m, is_active }));
}

/** Ganti semua lokasi milik satu regu (dari form regu). */
export function setGroupLocations(groupId: string, locationIds: string[]) {
  const store = getLocationStore();
  store.links = [
    ...store.links.filter((link) => link.group_id !== groupId),
    ...locationIds.map((locationId) => ({ group_id: groupId, location_id: locationId })),
  ];
}
