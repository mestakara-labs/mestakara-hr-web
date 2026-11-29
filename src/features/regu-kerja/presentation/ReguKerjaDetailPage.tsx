"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, Pencil, Users } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";

import { InfoColumns, InfoList, InfoNote, InfoPanel, InfoRow } from "@/components/shared/InfoPanel";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, formatDayName, toDateText } from "@/lib/date";
import { ROTATION_MODE, shiftOnDate } from "../domain/schedule-rules";
import { hariLiburModule } from "@/features/hari-libur";
import { shiftModule } from "@/features/shift";
import type { GroupMemberResource } from "../domain/work-group";
import { polaKerjaModule } from "@/features/pola-kerja";
import { reguKerjaModule } from "../regu-kerja.factory";

import { EndMemberDialog } from "./EndMemberDialog";
import { MembersTable, type TodayShift } from "./MembersTable";
import { ReguLokasiCard } from "./ReguLokasiCard";
import { RotationPreview } from "./RotationPreview";

const LIST_URL = "/dashboard/jadwal/regu";

/**
 * Halaman DETAIL REGU KERJA:
 *
 *   [←] Nama Regu                                              [✎ Edit]
 *   Info regu: lokasi, pola, mode rotasi, Tanggal Mulai Berlaku Jadwal, ketua
 *   Lokasi Absen Mobile: peta + statistik absen mobile bulan ini           [Atur Lokasi]
 *   Anggota (aktif & riwayat)                        [Kelola Anggota] -> /regu/{id}/anggota
 *   Pratinjau Rotasi 4 Minggu (proyeksi + shift kosong)
 */
export function ReguKerjaDetailPage({ id }: { id: string }) {
  const groupRequest = useLoad(() => reguKerjaModule.repository.get(id), [id]);
  const patterns = useLoad(() => polaKerjaModule.repository.list(), []);
  const shifts = useLoad(() => shiftModule.repository.list(), []);
  const holidays = useLoad(() => hariLiburModule.repository.list(), []);
  const requests = [groupRequest, patterns, shifts, holidays];

  const [endingMember, setEndingMember] = useState<GroupMemberResource | null>(null);

  if (requests.some((request) => request.loading)) return <PageLoading label="Memuat data regu kerja..." />;
  const group = groupRequest.data;
  const pattern = patterns.data?.find((item) => item.id === group?.work_pattern.id);
  const failed = requests.find((request) => request.error);
  if (failed || !group || !pattern || !shifts.data || !holidays.data) {
    return <PageError message={failed?.error ?? "Regu kerja tidak ditemukan."} />;
  }

  // Shift hari ini per anggota (kolom Shift Hari Ini), dihitung dari pola & rotasi regu seperti pratinjau rotasi.
  const today = toDateText(new Date());
  const shiftToday = (member: GroupMemberResource): TodayShift => {
    const result = shiftOnDate(
      { rotation_mode: group.rotation_mode, rotate_every_days: group.rotate_every_days, anchor_date: group.anchor_date },
      pattern,
      { id: member.id, employee_id: member.employee.id, start_slot_id: member.start_slot.id, start_date: member.start_date, end_date: member.end_date },
      today,
    );
    if (!result) return null;
    return shifts.data?.find((shift) => shift.id === result.shiftId) ?? "off";
  };

  // Kunci pratinjau: berubah setiap kali anggota berubah, supaya proyeksinya dihitung ulang.
  const previewKey = group.members.map((member) => `${member.id}:${member.end_date}`).join("|");

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" asChild className="shrink-0 rounded-full">
            <Link href={LIST_URL} aria-label="Kembali">
              <ChevronLeft />
            </Link>
          </Button>
          <div>
            <h1 className="typo-h3 text-fg-heading">{group.name}</h1>
            <p className="mt-1 typo-body-m text-fg-secondary">
              {group.sub_unit.name}
              {group.placement_object && ` · ${group.placement_object.name}`} · {group.active_member_count} anggota aktif / akan datang
            </p>
          </div>
        </div>
        <Button variant="outline" asChild>
          <Link href={`${LIST_URL}/${group.id}/edit`}>
            <Pencil />
            Edit
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent>
          <InfoPanel bare>
            <InfoColumns>
              <InfoList>
                <InfoRow label="Pola Kerja">
                  {pattern.name}
                  <InfoNote>
                    {pattern.slots.length} slot · siklus {pattern.cycle_days} hari
                  </InfoNote>
                </InfoRow>
                <InfoRow label="Mode Rotasi">
                  {group.rotation_mode === ROTATION_MODE.rotating
                    ? `Bergilir tiap ${group.rotate_every_days} hari`
                    : "Tetap"}
                </InfoRow>
              </InfoList>
              <InfoList>
                <InfoRow label="Tanggal Mulai Berlaku Jadwal">
                  {formatDate(group.anchor_date)}
                  <InfoNote>{formatDayName(group.anchor_date)} · Hari ke-1 pola</InfoNote>
                </InfoRow>
                <InfoRow label="Ketua Regu">{group.leader?.name}</InfoRow>
              </InfoList>
            </InfoColumns>
          </InfoPanel>
          {group.description && <p className="mt-4 typo-body-s text-fg-secondary">{group.description}</p>}
        </CardContent>
      </Card>

      <ReguLokasiCard group={group} editHref={`${LIST_URL}/${group.id}/edit`} />

      <Card>
        <CardHeader>
          <CardTitle>Anggota</CardTitle>
          <CardDescription>
            Shift hari ini ({formatDayName(today)}, {formatDate(today)}) mengikuti pola dan rotasi regu. Untuk mengganti orang:
            akhiri keanggotaan yang lama, lalu tambahkan pengganti lewat Kelola Anggota.
          </CardDescription>
          <CardAction>
            <Button size="sm" asChild>
              <Link href={`${LIST_URL}/${group.id}/anggota`}>
                <Users />
                Kelola Anggota
              </Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <MembersTable members={group.members} shiftToday={shiftToday} onEnd={setEndingMember} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pratinjau Rotasi 4 Minggu</CardTitle>
          <CardDescription>Dihitung dari pola, mode rotasi, dan anggota regu. Hari libur ditandai merah.</CardDescription>
        </CardHeader>
        <CardContent>
          <RotationPreview key={previewKey} groupId={group.id} shifts={shifts.data} holidays={holidays.data} />
        </CardContent>
      </Card>

      <EndMemberDialog
        groupId={group.id}
        member={endingMember}
        onClose={() => setEndingMember(null)}
        onSaved={groupRequest.reload}
      />
    </div>
  );
}

