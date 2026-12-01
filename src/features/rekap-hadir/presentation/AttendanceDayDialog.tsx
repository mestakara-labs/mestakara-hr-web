"use client";

import Link from "next/link";
import { LogIn, LogOut, Pencil, UserRound } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@mestakara/ui/dialog";
import { Spinner } from "@mestakara/ui/spinner";

import { InfoPanel, InfoRow } from "@/components/shared/InfoPanel";
import { LocationMap } from "@/components/shared/map";
import { REVIEW_STATUS_OPTIONS } from "@/features/absen-bertanda";
import { moodOption } from "@/features/mood";
import { useLoad } from "@/hooks/useLoad";
import type { EmployeeIdentity } from "@/types/api/employee-identity";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import type { ClockNoteCode, RecordClock } from "../domain/attendance-record";
import { CLOCK_NOTE_TONE, displayTime, MODE_LABEL, RECORD_FLAG_LABEL, RECORD_FLAG_TONE, RECORDER_LABEL } from "../domain/attendance-record-rules";
import type { ClockIntegrity, DayClockDetail, EmployeeRecordRow } from "../domain/employee-attendance";
import { rekapHadirModule } from "../rekap-hadir.factory";

/** Karyawan & tanggal yang dibuka. `record` = baris tabel (bila ada) untuk kode, keterangan jam, tanda, dan pencatat. */
export interface AttendanceDayTarget {
  employee: Pick<EmployeeIdentity, "id" | "name" | "position_title" | "position_description" | "work_group_name">;
  date: string;
  record?: EmployeeRecordRow | null;
  /** Kode daftar hadir dari kalender bila tidak ada baris tabel */
  code?: string | null;
}

interface AttendanceDayDialogProps {
  /** null = pop up tertutup */
  target: AttendanceDayTarget | null;
  /** Alamat Detail Absensi Karyawan (tombol kiri bawah); kosong = tombol tidak tampil */
  employeeHref?: (employeeId: string) => string;
  /** Alamat Koreksi Manual (form absen manual terisi karyawan & tanggal); kosong = tombol tidak tampil */
  correctionHref?: (employeeId: string, date: string) => string;
  onClose: () => void;
}

/**
 * POP UP "DETAIL ABSEN" satu karyawan pada satu tanggal (desain v2 "Pop Up/Detail Absen per Tanggal"):
 *
 *   ┌ Detail Absen · Kam, 19 Nov 2026 ─────────────────────────────── × ┐
 *   │ Siti Rahmawati · Pemetik Teh · Regu Petik A                        │
 *   │ [Shift Pagi 06.00–14.00] [Kode K] [Tepat waktu] [Offline]   Sumber │
 *   │ → Absen Masuk                    ← Absen Pulang                    │
 *   │ [peta mini]                      [peta mini]                        │
 *   │ Jam (HP), Diterima Server, Lokasi, Jarak, Koordinat, Perangkat,     │
 *   │ Integritas                                                          │
 *   │ Durasi Kerja · Mood · Ditinjau · Catatan                            │
 *   │ [✎ Koreksi Manual] [Detail Absensi Karyawan]               [Tutup] │
 *   └─────────────────────────────────────────────────────────────────────┘
 *
 * Rincian HP, server, perangkat, durasi, dan mood dimuat dari GET /employees/{id}/attendance-records/{date}; sampai
 * termuat (atau bila 404), isi diambil dari baris tabel.
 */
export function AttendanceDayDialog({ target, employeeHref, correctionHref, onClose }: AttendanceDayDialogProps) {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[56rem]">
        {target && (
          <DialogBody
            key={`${target.employee.id}|${target.date}`}
            target={target}
            employeeHref={employeeHref}
            correctionHref={correctionHref}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

const SOURCE_LABEL: Record<string, string> = {
  mobile: "Mobile",
  supervisor: "Absen oleh atasan",
  manual: "Absen manual",
  import: "Unggah Excel",
  leave_request: "Approval Izin/Cuti",
  schedule: "Jadwal Kerja",
};

/** "8 jam 21 menit" */
function durationLabel(minutes: number | null | undefined): string {
  if (minutes == null) return "-";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${hours} jam${rest ? ` ${rest} menit` : ""}` : `${rest} menit`;
}

/** "3 jam 23 menit" untuk jeda kirim */
const delayLabel = (minutes: number) => durationLabel(minutes);

/** "OK · tidak root · lokasi asli" atau daftar masalah. */
function integrityLabel(integrity: ClockIntegrity | null): { text: string; ok: boolean } | null {
  if (!integrity) return null;
  const problems = [
    integrity.rooted && "HP di-root",
    integrity.emulator && "emulator",
    integrity.mocked_location && "lokasi palsu",
    integrity.developer_mode && "mode pengembang aktif",
  ].filter(Boolean) as string[];
  return problems.length ? { text: problems.join(" · "), ok: false } : { text: "OK · tidak root · lokasi asli", ok: true };
}

/** Gabungan baris tabel + detail per tanggal untuk satu absen. */
interface ClockView {
  time: string;
  fromDevice: boolean;
  receivedTime: string | null;
  delay: number | null;
  location: string | null;
  distance: number | null;
  radius: number | null;
  inside: boolean | null;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  device: string | null;
  integrity: ClockIntegrity | null;
  note: { code: ClockNoteCode; label: string } | null;
}

function hhmm(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const match = /T(\d{2}):(\d{2})/.exec(iso);
  return match ? `${match[1]}.${match[2]}` : null;
}

function toClockView(row: RecordClock | null | undefined, detail: DayClockDetail | null | undefined): ClockView | null {
  if (!row && !detail) return null;
  const distance = detail?.distance_m ?? row?.distance_m ?? null;
  const radius = detail?.radius_m ?? null;
  const flaggedOutside = detail?.flags.includes("outside_area") ?? false;
  const inside = row?.inside_area ?? (flaggedOutside ? false : distance != null && radius != null ? distance <= radius : null);
  return {
    time: detail?.time ?? row?.time ?? "",
    fromDevice: (detail?.time_source ?? row?.time_source) === "device",
    receivedTime: hhmm(detail?.received_at ?? row?.received_at),
    delay: detail?.sync_delay_minutes ?? row?.sync_delay_minutes ?? null,
    location: detail?.location_name ?? row?.location_name ?? null,
    distance,
    radius,
    inside,
    latitude: detail?.latitude ?? row?.latitude ?? null,
    longitude: detail?.longitude ?? row?.longitude ?? null,
    accuracy: detail?.accuracy_m ?? row?.accuracy_m ?? null,
    device: detail?.device_name ?? null,
    integrity: detail?.integrity ?? null,
    note: row?.note ? { code: row.note.code, label: row.note.label } : null,
  };
}

function DialogBody({ target, employeeHref, correctionHref, onClose }: Omit<AttendanceDayDialogProps, "target"> & { target: AttendanceDayTarget }) {
  const { employee, date, record } = target;
  const detail = useLoad(() => rekapHadirModule.employeeRepository.day(employee.id, date), [employee.id, date]);
  const day = detail.data;

  const dateLabel = new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const shift = day?.shift ?? record?.shift ?? null;
  const code = record?.attendance_code ?? target.code ?? null;
  const clockIn = toClockView(record?.clock_in, day?.clock_in);
  const clockOut = toClockView(record?.clock_out, day?.clock_out);
  const reviewStatus = day?.review?.status ?? record?.review?.status;
  const review = reviewStatus ? REVIEW_STATUS_OPTIONS.find((option) => option.value === reviewStatus) : undefined;
  const source = day?.source ?? record?.source ?? null;
  const moods = [day?.mood.clock_in, day?.mood.clock_out].map((value) => moodOption(value)).filter((mood) => mood !== null);
  const note = day?.note ?? null;

  return (
    <>
      <DialogHeader>
        <DialogTitle>Detail Absen · {dateLabel}</DialogTitle>
        <DialogDescription>{[employee.name, formatOptionalPositionTitle(employee.position_title, employee.position_description), employee.work_group_name].filter(Boolean).join(" · ")}</DialogDescription>
      </DialogHeader>

      <div className="flex flex-wrap items-center gap-2">
        {shift && (
          <Badge variant="success" dot={false}>
            Shift {shift.name} {displayTime(shift.start)}–{displayTime(shift.end)}
          </Badge>
        )}
        {code && (
          <Badge variant="neutral" dot={false}>
            Kode {code}
          </Badge>
        )}
        {clockIn?.note && <Badge variant={CLOCK_NOTE_TONE[clockIn.note.code]}>{clockIn.note.label}</Badge>}
        {record?.mode === "field_duty" && <Badge variant="info">{MODE_LABEL.field_duty}</Badge>}
        {record?.flags
          .filter((flag) => flag !== "field_duty")
          .map((flag) => (
            <Badge key={flag} variant={RECORD_FLAG_TONE[flag]}>
              {RECORD_FLAG_LABEL[flag]}
            </Badge>
          ))}
        {detail.loading && <Spinner className="size-4 text-fg-tertiary" />}
        <span className="ml-auto typo-body-s text-fg-tertiary">Sumber: {source ? (SOURCE_LABEL[source] ?? source) : "-"}</span>
      </div>

      {clockIn || clockOut ? (
        <div className="grid gap-5 md:grid-cols-2">
          <ClockPanel title="Absen Masuk" icon="in" clock={clockIn} />
          <ClockPanel title="Absen Pulang" icon="out" clock={clockOut} />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-border p-6 text-center typo-body-s text-fg-tertiary">
          {detail.loading ? "Memuat detail absen..." : `Tidak ada absen pada tanggal ini${code ? ` (kode ${code})` : ""}.`}
        </p>
      )}

      <dl className="grid gap-4 sm:grid-cols-4">
        <div>
          <dt className="typo-body-s text-fg-tertiary">Durasi Kerja</dt>
          <dd className="typo-body-m text-fg-heading">{durationLabel(day?.work_minutes)}</dd>
        </div>
        <div>
          <dt className="typo-body-s text-fg-tertiary">Mood</dt>
          <dd className="typo-body-m text-fg-heading">
            {moods.length ? moods.map((mood) => `${mood.label} ${mood.emoji}`).join(" → ") : "-"}
          </dd>
        </div>
        <div>
          <dt className="typo-body-s text-fg-tertiary">Ditinjau</dt>
          <dd>
            {review ? <Badge variant={review.tone}>{review.label}</Badge> : <span className="typo-body-m text-fg-heading">Tidak perlu ditinjau</span>}
            {day?.review?.reviewed_by && <p className="typo-body-s text-fg-tertiary">oleh {day.review.reviewed_by.name}</p>}
          </dd>
        </div>
        <div>
          <dt className="typo-body-s text-fg-tertiary">{record?.recorded_by && record.recorded_by.type !== "self" ? "Dicatat oleh" : "Catatan"}</dt>
          <dd className="typo-body-m text-fg-heading">
            {record?.recorded_by && record.recorded_by.type !== "self"
              ? `${RECORDER_LABEL[record.recorded_by.type]}${record.recorded_by.name ? ` · ${record.recorded_by.name}` : ""}`
              : (note ?? day?.review?.note ?? "-")}
          </dd>
        </div>
      </dl>

      <DialogFooter className="gap-2 sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {correctionHref && (
            <Button variant="outline" asChild>
              <Link href={correctionHref(employee.id, date)}>
                <Pencil />
                Koreksi Manual
              </Link>
            </Button>
          )}
          {employeeHref && (
            <Button variant="outline" asChild>
              <Link href={employeeHref(employee.id)}>
                <UserRound />
                Detail Absensi Karyawan
              </Link>
            </Button>
          )}
        </div>
        <Button variant="outline" onClick={onClose}>
          Tutup
        </Button>
      </DialogFooter>
    </>
  );
}

/** Satu kolom absen masuk / pulang: peta mini + rincian. */
function ClockPanel({ title, icon, clock }: { title: string; icon: "in" | "out"; clock: ClockView | null }) {
  const Icon = icon === "in" ? LogIn : LogOut;
  const hasPoint = clock?.latitude != null && clock.longitude != null;
  const integrity = integrityLabel(clock?.integrity ?? null);

  return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 typo-label-l text-fg-brand">
        <Icon className="size-4" />
        {title}
      </h3>
      {!clock ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-center typo-body-s text-fg-tertiary">Belum ada absen.</p>
      ) : (
        <>
          {hasPoint && (
            <LocationMap
              className="h-40"
              pins={[{ id: "event", latitude: clock.latitude!, longitude: clock.longitude!, tone: clock.inside === false ? "danger" : "info" }]}
              ariaLabel={`Peta ${title.toLowerCase()}`}
            />
          )}
          <InfoPanel>
            <InfoRow label={clock.fromDevice ? "Jam (HP)" : "Jam"}>{displayTime(clock.time)}</InfoRow>
            <InfoRow label="Diterima Server">
              {clock.receivedTime ? (
                clock.delay ? (
                  <span className="text-fg-warning">
                    {clock.receivedTime} · jeda {delayLabel(clock.delay)} (offline)
                  </span>
                ) : (
                  `${clock.receivedTime} · online`
                )
              ) : null}
            </InfoRow>
            <InfoRow label="Lokasi">{clock.location}</InfoRow>
            <InfoRow label="Jarak">
              {clock.distance === null ? (
                "Tanpa cek area"
              ) : (
                <span className={clock.inside === false ? "text-fg-danger" : "text-fg-success"}>
                  {clock.distance} m dari titik
                  {clock.radius != null
                    ? ` · ${clock.inside === false ? "di luar" : "dalam"} radius ${clock.radius} m`
                    : ` · ${clock.inside === false ? "di luar area" : "dalam area"}`}
                </span>
              )}
            </InfoRow>
            <InfoRow label="Koordinat">
              {hasPoint ? `${clock.latitude!.toFixed(4)}, ${clock.longitude!.toFixed(4)}${clock.accuracy ? ` · akurasi ${clock.accuracy} m` : ""}` : null}
            </InfoRow>
            <InfoRow label="Perangkat">{clock.device}</InfoRow>
            <InfoRow label="Integritas">
              {integrity ? <span className={integrity.ok ? undefined : "text-fg-danger"}>{integrity.text}</span> : null}
            </InfoRow>
          </InfoPanel>
        </>
      )}
    </section>
  );
}
