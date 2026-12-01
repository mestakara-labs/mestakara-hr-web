"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, Save, Users, WandSparkles } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { Checkbox } from "@mestakara/ui/checkbox";
import { toast } from "@mestakara/ui/sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";

import { useFrozenTable } from "@/components/shared/data-table";
import { BulkConfirmDialog } from "@/components/shared/BulkConfirmDialog";
import { DateField, SelectField } from "@/components/shared/FormFields";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { TimeInput } from "@/components/shared/TimeInput";
import { reguKerjaModule } from "@/features/regu-kerja";
import { useLoad } from "@/hooks/useLoad";
import { describeFailures, showBulkResult } from "@/lib/bulk-result";
import { formatDate, toDateText } from "@/lib/date";
import { ApiError } from "@/lib/http-client";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import type { GroupPreviewMember } from "../../domain/manual-attendance";
import { BLOCK_REASON_LABEL, clockNote, MEMBER_STATUS_LABEL, reasonError } from "../../domain/manual-attendance-rules";
import { rekapHadirModule } from "../../rekap-hadir.factory";
import { ReasonField, shiftLabel } from "./ManualFormParts";

/** Jam per anggota yang sedang diisi: { [employeeId]: { clock_in, clock_out } }. */
type Times = Record<string, { clock_in: string; clock_out: string }>;

/**
 * Tab PER REGU (MASSAL) di Tambah Absen Karyawan (desain v2):
 *
 *   [Regu ▾] [Tanggal] [Lokasi Absen ▾]
 *   Alasan Absen Manual * (teks bebas + jawaban cepat)
 *   ✨ Isi semua yang dicentang: Masuk [07.00] Pulang [14.00] [Terapkan]       Jadwal: Shift Pagi 07.00–14.00
 *   ┌ Anggota Regu ───────────────────────────────────────────────────────────────┐
 *   │ ☑ Karyawan | Jabatan | Status Saat Ini | Jam Masuk | Jam Pulang | Keterangan │
 *   │   (yang sudah absen lengkap / sedang cuti otomatis dilewati, tidak bisa dicentang)
 *   └─────────────────────────────────────────────────────────────────────────────┘
 *   [4 karyawan akan dicatat · 2 dilewati                     [Batal] [Simpan 4 Absen]]
 *
 * Jam yang sudah ada dari aplikasi tidak ditimpa: isiannya dikunci (mis. hanya absen pulang yang dicatat).
 */
export function PerReguForm({ backHref }: { backHref: string }) {
  // Kolom nama karyawan (dan kolom di depannya) dibekukan saat tabel digeser.
  const frozen = useFrozenTable(["select", "employee"], "employee");
  const router = useRouter();
  const [groupId, setGroupId] = useState("");
  const [date, setDate] = useState(() => toDateText(new Date()));
  const [locationId, setLocationId] = useState("");
  const [reason, setReason] = useState("");
  const [reasonMessage, setReasonMessage] = useState<string | undefined>();
  const [checked, setChecked] = useState<string[]>([]);
  const [times, setTimes] = useState<Times>({});
  const [bulkIn, setBulkIn] = useState("");
  const [bulkOut, setBulkOut] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  const groups = useLoad(() => reguKerjaModule.repository.list(), []);
  const preview = useLoad(
    () => (groupId && date ? rekapHadirModule.manualRepository.groupPreview(groupId, date) : Promise.resolve(null)),
    [groupId, date],
  );
  const members = preview.data?.members ?? [];
  const shift = preview.data?.shift ?? null;
  const group = groups.data?.find((item) => item.id === groupId);

  /** Ganti regu / tanggal: pilihan & jam dikosongkan (anggota & statusnya berubah). */
  function resetSelection() {
    setChecked([]);
    setTimes({});
    setLocationId("");
  }

  const timeOf = (member: GroupPreviewMember) => ({
    clock_in: member.existing?.clock_in ?? times[member.employee.id]?.clock_in ?? "",
    clock_out: member.existing?.clock_out ?? times[member.employee.id]?.clock_out ?? "",
  });

  function setTime(employeeId: string, key: "clock_in" | "clock_out", value: string) {
    setTimes((previous) => {
      const current = previous[employeeId] ?? { clock_in: "", clock_out: "" };
      return { ...previous, [employeeId]: { ...current, [key]: value } };
    });
  }

  /** Isi jam semua yang dicentang (jam dari aplikasi tetap). */
  function applyBulk() {
    setTimes((previous) => {
      const next = { ...previous };
      checked.forEach((id) => {
        next[id] = { clock_in: bulkIn || previous[id]?.clock_in || "", clock_out: bulkOut || previous[id]?.clock_out || "" };
      });
      return next;
    });
  }

  const selectable = members.filter((member) => member.selectable);
  const chosen = selectable.filter((member) => checked.includes(member.employee.id));
  const skipped = members.length - selectable.length;
  const missingTime = chosen.filter((member) => !timeOf(member).clock_in && !timeOf(member).clock_out);

  function askConfirm() {
    const message = reasonError(reason);
    setReasonMessage(message);
    if (message) return;
    if (!locationId) {
      toast.error("Lokasi absen wajib dipilih");
      return;
    }
    if (missingTime.length > 0) {
      toast.error("Jam belum diisi", { description: `${missingTime.map((member) => member.employee.name).join(", ")}: isi jam masuk atau pulang.` });
      return;
    }
    setConfirming(true);
  }

  async function save() {
    setSaving(true);
    try {
      const response = await rekapHadirModule.manualRepository.create({
        mode: "work_group",
        work_group_id: groupId,
        date,
        location_id: locationId,
        reason,
        note: "",
        // Hanya jam yang BARU diisi admin yang dikirim (jam dari aplikasi tidak ditimpa server).
        entries: chosen.map((member) => ({
          employee_id: member.employee.id,
          clock_in: member.existing?.clock_in ? "" : timeOf(member).clock_in,
          clock_out: member.existing?.clock_out ? "" : timeOf(member).clock_out,
        })),
      });
      const nameOf = (id: string) => members.find((member) => member.employee.id === id)?.employee.name ?? id;
      const failures = [
        ...response.data.failed.map((item) => ({ id: item.employee_id, label: nameOf(item.employee_id), message: item.message })),
        ...response.data.skipped.map((item) => ({
          id: item.employee_id,
          label: nameOf(item.employee_id),
          message: BLOCK_REASON_LABEL[item.reason as keyof typeof BLOCK_REASON_LABEL] ?? item.reason,
        })),
      ];
      showBulkResult({ succeeded: response.data.created.length, failed: failures, noun: "absen manual", verb: "disimpan" });
      if (response.data.created.length > 0) router.push(backHref);
      else setConfirming(false);
    } catch (error) {
      toast.error("Absen manual gagal disimpan", {
        description: error instanceof ApiError ? (error.errors ? describeFailures(Object.entries(error.errors).map(([id, messages]) => ({ id, message: messages[0] }))) : error.message) : "Terjadi kesalahan.",
      });
      setConfirming(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-3">
            <SelectField
              id="work_group_id"
              label="Regu"
              required
              value={groupId}
              onChange={(value) => {
                setGroupId(value);
                resetSelection();
              }}
              options={(groups.data ?? []).map((item) => ({ value: item.id, label: `${item.name} · ${item.active_member_count} anggota` }))}
              emptyLabel="Pilih regu"
              disabled={saving || !groups.data}
            />
            <DateField
              id="group_date"
              label="Tanggal"
              required
              value={date}
              onChange={(value) => {
                setDate(value);
                resetSelection();
              }}
              disableFuture
              disabled={saving}
            />
            <SelectField
              id="group_location"
              label="Lokasi Absen"
              required
              value={locationId}
              onChange={setLocationId}
              options={(preview.data?.locations ?? []).map((location) => ({ value: location.id, label: location.name }))}
              emptyLabel={groupId ? "Pilih lokasi" : "Pilih regu dulu"}
              disabled={saving || !preview.data}
            />
          </div>
          <ReasonField
            id="group_reason"
            value={reason}
            onChange={(value) => {
              setReason(value);
              setReasonMessage(undefined);
            }}
            error={reasonMessage}
            disabled={saving}
          />
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-subtle px-4 py-3">
            <span className="flex items-center gap-2 typo-label-m text-fg-brand">
              <WandSparkles className="size-4" />
              Isi semua yang dicentang:
            </span>
            <label className="flex items-center gap-2 typo-body-s text-fg-secondary">
              Masuk
              <TimeInput value={bulkIn} onChange={setBulkIn} className="w-32" aria-label="Jam masuk untuk semua" />
            </label>
            <label className="flex items-center gap-2 typo-body-s text-fg-secondary">
              Pulang
              <TimeInput value={bulkOut} onChange={setBulkOut} className="w-32" aria-label="Jam pulang untuk semua" />
            </label>
            <Button variant="outline" size="sm" onClick={applyBulk} disabled={checked.length === 0 || (!bulkIn && !bulkOut)}>
              Terapkan
            </Button>
            <span className="ml-auto typo-body-s text-fg-tertiary">Jadwal: {shiftLabel(shift)}</span>
          </div>
        </CardContent>
      </Card>

      {groupId && (
        <Card>
          <CardHeader>
            <CardTitle>Anggota {group?.name ?? "Regu"}</CardTitle>
            <CardDescription>
              Centang karyawan yang akan dicatat. Karyawan yang sudah absen lengkap atau sedang cuti/izin otomatis dilewati.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {preview.loading && <PageLoading label="Memuat anggota regu..." />}
            {preview.error && <PageError message={preview.error} />}
            {preview.data && (
              <div className="overflow-hidden rounded-lg border border-border">
                <Table striped className="min-w-[56rem]">
                  <TableHeader>
                    <TableRow>
                      <TableHead {...frozen.head("select", "w-10")}>
                        <Checkbox
                          aria-label="Pilih semua anggota yang bisa dicatat"
                          checked={selectable.length > 0 && chosen.length === selectable.length}
                          onCheckedChange={(value) => setChecked(value === true ? selectable.map((member) => member.employee.id) : [])}
                        />
                      </TableHead>
                      <TableHead {...frozen.head("employee", "min-w-56")}>Karyawan</TableHead>
                      <TableHead>Jabatan</TableHead>
                      <TableHead>Status Saat Ini</TableHead>
                      <TableHead>Jam Masuk</TableHead>
                      <TableHead>Jam Pulang</TableHead>
                      <TableHead>Keterangan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="py-8 text-center text-fg-tertiary">
                          Tidak ada anggota aktif di tanggal ini.
                        </TableCell>
                      </TableRow>
                    )}
                    {members.map((member) => {
                      const id = member.employee.id;
                      const isChecked = checked.includes(id);
                      const time = timeOf(member);
                      const inNote = clockNote(time.clock_in, shift, "in");
                      return (
                        <TableRow key={id}>
                          <TableCell {...frozen.cell("select")}>
                            <Checkbox
                              aria-label={`Pilih ${member.employee.name}`}
                              checked={isChecked}
                              disabled={!member.selectable || saving}
                              onCheckedChange={(value) =>
                                setChecked((previous) => (value === true ? [...previous, id] : previous.filter((item) => item !== id)))
                              }
                            />
                          </TableCell>
                          <TableCell {...frozen.cell("employee")}>
                            <p className="font-medium text-fg-link">{member.employee.name}</p>
                            <p className="typo-body-s text-fg-tertiary">{member.employee.nik ? `NIK ${member.employee.nik}` : "-"}</p>
                          </TableCell>
                          <TableCell>{formatOptionalPositionTitle(member.employee.position_title, member.employee.position_description) ?? "-"}</TableCell>
                          <TableCell>
                            <Badge variant={member.current_status === "not_clocked" ? "neutral" : member.selectable ? "info" : "success"} dot={false}>
                              {MEMBER_STATUS_LABEL[member.current_status]}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {member.selectable ? (
                              <TimeInput
                                className="w-28"
                                value={time.clock_in}
                                disabled={!isChecked || Boolean(member.existing?.clock_in) || saving}
                                onChange={(value) => setTime(id, "clock_in", value)}
                                aria-label={`Jam masuk ${member.employee.name}`}
                              />
                            ) : (
                              "–"
                            )}
                          </TableCell>
                          <TableCell>
                            {member.selectable ? (
                              <TimeInput
                                className="w-28"
                                value={time.clock_out}
                                disabled={!isChecked || Boolean(member.existing?.clock_out) || saving}
                                onChange={(value) => setTime(id, "clock_out", value)}
                                aria-label={`Jam pulang ${member.employee.name}`}
                              />
                            ) : (
                              "–"
                            )}
                          </TableCell>
                          <TableCell className="typo-body-s">
                            {!member.selectable ? (
                              <span className="text-fg-tertiary">
                                dilewati: {member.skip_reason ? BLOCK_REASON_LABEL[member.skip_reason].toLowerCase() : "-"}
                              </span>
                            ) : (
                              <div className="flex flex-col items-start gap-0.5">
                                {inNote && (
                                  <Badge variant={inNote.code === "on_time" ? "success" : "warning"} dot={false}>
                                    {inNote.label}
                                  </Badge>
                                )}
                                {member.existing?.clock_in && <span className="text-fg-tertiary">hanya absen pulang yang dicatat</span>}
                                {isChecked && !time.clock_out && !member.existing?.clock_out && time.clock_in && (
                                  <span className="text-fg-tertiary">pulang belum diisi</span>
                                )}
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-sidebar px-4 py-3 text-sidebar-fg">
              <span className="typo-label-m">
                {chosen.length} karyawan akan dicatat · {skipped} dilewati
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-sidebar-fg hover:bg-sidebar-hover hover:text-sidebar-fg"
                  onClick={() => router.push(backHref)}
                  disabled={saving}
                >
                  Batal
                </Button>
                <Button size="sm" onClick={askConfirm} disabled={chosen.length === 0 || saving}>
                  <Save />
                  Simpan {chosen.length} Absen
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <BulkConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        busy={saving}
        icon={Users}
        title={`Simpan ${chosen.length} absen manual?`}
        description="Absen ditandai Manual di Rekap Daftar Hadir dan tercatat di Log Audit."
        stats={[
          { value: chosen.length, label: "Karyawan" },
          { value: formatDate(date), label: "Tanggal" },
          { value: skipped, label: "Dilewati" },
        ]}
        details={
          <ul className="divide-y divide-border">
            {chosen.map((member) => (
              <li key={member.employee.id} className="flex items-center justify-between gap-3 px-3 py-2 typo-body-s">
                <span className="text-fg-link">{member.employee.name}</span>
                <span className="text-fg-secondary tabular-nums">
                  {timeOf(member).clock_in || "--.--"} – {timeOf(member).clock_out || "--.--"}
                </span>
              </li>
            ))}
          </ul>
        }
        impacts={[{ icon: CalendarCheck, text: "Kehadiran hari itu terisi kode K dan ikut dihitung di Daftar Upah." }]}
        confirmLabel={`Simpan ${chosen.length} Absen`}
        confirmIcon={Save}
        onConfirm={save}
      />
    </div>
  );
}
