"use client";

import { UserMinus } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@mestakara/ui/avatar";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";

import { useFrozenTable } from "@/components/shared/data-table";
import { formatShiftTime, shiftDurationMinutes, type ShiftResource } from "@/features/shift";
import { ShiftBadge } from "@/features/shift/ui";
import { getInitials } from "@/lib/initials";

import type { GroupMemberResource } from "../domain/work-group";

/** Warna badge status keanggotaan. */
const PERIOD_BADGE = { Aktif: "success", "Akan Datang": "info", Selesai: "neutral" } as const;

/** Shift seorang anggota HARI INI: shift kerja, "off" = libur sesuai pola, null = tidak aktif hari ini. */
export type TodayShift = ShiftResource | "off" | null;

interface MembersTableProps {
  members: GroupMemberResource[];
  /** Shift hari ini per anggota (dihitung dari pola & rotasi regu) */
  shiftToday: (member: GroupMemberResource) => TodayShift;
  onEnd: (member: GroupMemberResource) => void;
}

/** "5 jam" / "4,5 jam" — lama kerja shift (tanpa istirahat). */
function workHours(shift: ShiftResource): string {
  const minutes = shiftDurationMinutes(shift.start_time, shift.end_time) - (shift.break_minutes ?? 0);
  return `${(Math.round((minutes / 60) * 10) / 10).toLocaleString("id-ID")} jam`;
}

/**
 * Tabel ANGGOTA REGU (desain v2 "Regu Kerja – Detail"; aktif di atas, lalu riwayat):
 *
 *   Karyawan (avatar + NIK) | Status Kepegawaian | Shift Hari Ini (kode berwarna, nama, jam · durasi) | Status | [Akhiri]
 *
 * Kolom Slot Awal, Bergabung, dan Sampai dihapus. Anggota yang belum bergabung / sudah selesai: "–" + keterangan.
 * Tombol [Akhiri] ada selama keanggotaan BELUM selesai (Aktif / Akan Datang), termasuk anggota
 * yang sudah punya tanggal akhir di masa depan (tanggalnya bisa diubah, mis. keluar lebih cepat).
 */
export function MembersTable({ members, shiftToday, onEnd }: MembersTableProps) {
  // Kolom nama karyawan (dan No) dibekukan saat tabel digeser.
  const frozen = useFrozenTable(["employee"], "employee");
  if (members.length === 0) {
    return <p className="py-6 text-center typo-body-s text-fg-tertiary">Belum ada anggota. Klik &ldquo;Kelola Anggota&rdquo;.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table className="min-w-200">
        <TableHeader>
          <TableRow>
            <TableHead {...frozen.head("employee", "min-w-56")}>Karyawan</TableHead>
            <TableHead>Status Kepegawaian</TableHead>
            <TableHead>Shift Hari Ini</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-16">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => (
            <TableRow key={member.id}>
              <TableCell {...frozen.cell("employee")}>
                <div className="flex items-center gap-3">
                  <Avatar size="sm">
                    {member.employee.photo_url && <AvatarImage src={member.employee.photo_url} alt={`Foto ${member.employee.name}`} />}
                    <AvatarFallback>{getInitials(member.employee.name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-fg-link">{member.employee.name}</p>
                    <p className="typo-body-s text-fg-tertiary">NIK {member.employee.nik ?? "-"}</p>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                {member.employee.employment_status ? (
                  <Badge variant="info" dot={false}>
                    {member.employee.employment_status.replace(/^Karyawan\s+/i, "")}
                  </Badge>
                ) : (
                  <span className="text-fg-tertiary">-</span>
                )}
              </TableCell>
              <TableCell>
                <TodayShiftCell member={member} shift={shiftToday(member)} />
              </TableCell>
              <TableCell>
                <Badge variant={PERIOD_BADGE[member.period]}>{member.period}</Badge>
              </TableCell>
              <TableCell>
                {member.period !== "Selesai" && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onEnd(member)}
                    title={member.end_date ? "Ubah tanggal terakhir keanggotaan" : "Akhiri keanggotaan"}
                    aria-label={`${member.end_date ? "Ubah tanggal terakhir" : "Akhiri keanggotaan"} ${member.employee.name}`}
                  >
                    <UserMinus />
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function TodayShiftCell({ member, shift }: { member: GroupMemberResource; shift: TodayShift }) {
  if (shift === null) {
    return (
      <div className="text-fg-tertiary">
        <p>–</p>
        <p className="typo-body-s">{member.period === "Akan Datang" ? "belum bergabung" : "keanggotaan selesai"}</p>
      </div>
    );
  }
  if (shift === "off") {
    return (
      <div className="flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-full bg-muted typo-label-s text-fg-secondary">L</span>
        <span className="text-fg-secondary">Libur sesuai pola</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <ShiftBadge shift={shift} />
      <div>
        <p className="font-medium text-fg-heading">Shift {shift.name}</p>
        <p className="typo-body-s text-fg-tertiary">
          {formatShiftTime(shift.start_time, shift.end_time)} · {workHours(shift)}
        </p>
      </div>
    </div>
  );
}
