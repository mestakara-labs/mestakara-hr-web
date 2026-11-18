/** Satu titik di peta (derajat desimal WGS84). */
export interface MapPoint {
  latitude: number;
  longitude: number;
}

/** Lingkaran lokasi absen: titik + radius meter. */
export interface MapCircle extends MapPoint {
  id: string;
  radius_m: number;
  /** Tulisan di atas titik, mis. "Blok Teh 12 · 150 m" */
  label?: string;
  /** Lokasi nonaktif digambar abu-abu */
  inactive?: boolean;
}

/** Penanda titik lain, mis. posisi GPS saat absen. */
export interface MapPin extends MapPoint {
  id: string;
  tone?: "danger" | "brand" | "info";
}
