"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";

import { InfoPanel, InfoRow } from "@/components/shared/InfoPanel";
import { LocationMap } from "@/components/shared/map";
import { useLoad } from "@/hooks/useLoad";
import { toDateText } from "@/lib/date";

import type { WorkGroupResource } from "../domain/work-group";
import { reguKerjaModule } from "../regu-kerja.factory";

/**
 * Kartu LOKASI ABSEN MOBILE di detail regu (desain figcraft "Regu Kerja – Detail"):
 *
 *   Lokasi Absen Mobile                                         [Atur Lokasi]
 *   ┌ peta: lingkaran radius ┐  ┌ 📍 Glamping Gunung Mas · radius 150 m  [Aktif] ┐
 *   │                        │  │ Absen bulan ini | Di luar area | Casual | Akun │
 *   └────────────────────────┘  └─────────────────────────────────────────────────┘
 */
export function ReguLokasiCard({ group, editHref }: { group: WorkGroupResource; editHref: string }) {
  const month = toDateText(new Date()).slice(0, 7);
  // Statistik bersifat pelengkap: gagal dimuat (mis. backend lama) cukup tidak ditampilkan.
  const stats = useLoad(() => reguKerjaModule.repository.getMobileStats(group.id, month), [group.id, month]);
  const locations = group.locations ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lokasi Absen Mobile</CardTitle>
        <CardDescription>Lokasi tempat anggota Casual regu ini boleh absen mandiri dari aplikasi Mestakara HR.</CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" asChild>
            <Link href={editHref}>
              <MapPin />
              Atur Lokasi
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {locations.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-6 text-center typo-body-s text-fg-tertiary">
            Regu ini belum punya lokasi absen, jadi anggotanya belum bisa absen mandiri. Pilih lokasi lewat tombol Atur Lokasi.
          </p>
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[1fr_24rem]">
            <LocationMap
              className="h-72"
              circles={locations.map((location) => ({
                id: location.id,
                latitude: location.latitude,
                longitude: location.longitude,
                radius_m: location.radius_m,
                label: `${location.name} · ${location.radius_m} m`,
                inactive: !location.is_active,
              }))}
            />
            <div className="flex flex-col gap-4">
              <ul className="flex flex-col gap-2">
                {locations.map((location) => (
                  <li key={location.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-fg-brand">
                      <MapPin className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate typo-label-l text-fg-heading">{location.name}</p>
                      <p className="typo-body-s text-fg-tertiary tabular-nums">
                        {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)} · radius {location.radius_m} m
                      </p>
                    </div>
                    <Badge variant={location.is_active ? "success" : "neutral"}>{location.is_active ? "Aktif" : "Nonaktif"}</Badge>
                  </li>
                ))}
              </ul>
              {stats.data && (
                <InfoPanel>
                  <InfoRow label="Absen bulan ini">{(stats.data.events_count ?? 0).toLocaleString("id-ID")} absen</InfoRow>
                  <InfoRow label="Di luar area">
                    {stats.data.outside_area_count} absen (
                    {(stats.data.outside_area_rate ?? 0).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%)
                  </InfoRow>
                  <InfoRow label="Anggota Casual">
                    {stats.data.casual_members} dari {stats.data.members_total} orang
                  </InfoRow>
                  <InfoRow label="Punya akun mobile">{stats.data.members_with_account} orang</InfoRow>
                </InfoPanel>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
