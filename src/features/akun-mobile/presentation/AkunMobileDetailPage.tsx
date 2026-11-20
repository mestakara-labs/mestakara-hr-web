"use client";

import { useState } from "react";
import Link from "next/link";
import { Ban, ChevronLeft, CircleCheck, CircleX, KeyRound, Pencil, ShieldCheck, Smartphone, Unlink, UserCheck, UserX } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { toast } from "@mestakara/ui/sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { InfoPanel, InfoRow } from "@/components/shared/InfoPanel";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { ABILITY } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, formatDateTime } from "@/lib/date";
import { ApiError } from "@/lib/http-client";

import { akunMobileModule } from "../akun-mobile.factory";
import type { MobileAccountDetail } from "../domain/mobile-account";
import {
  MOBILE_ACCOUNT_STATUS_LABEL,
  MOBILE_ACCOUNT_STATUS_TONE,
  shortEmploymentStatus,
} from "../domain/mobile-account-rules";
import { ResetPasswordDialog, UnbindDeviceDialog, UsernameDialog } from "./AccountActionDialogs";
import { AKUN_MOBILE_URL } from "./AkunMobileListPage";

type OpenDialog = "none" | "reset" | "unbind" | "revoke" | "username" | "toggle-active";

/**
 * Halaman DETAIL AKUN (desain figcraft "Akun & Perangkat – Detail Akun"):
 *
 *   [←] Nama karyawan  [Casual] [Aktif]                     [Reset Kata Sandi] [Nonaktifkan Akun]
 *   ┌ Pengenal Login ─────────────── [Ubah] ┐  ┌ Kemampuan di Aplikasi ┐
 *   ┌ Perangkat Terikat ── [Cabut Token] [Lepas Ikatan HP] ┐  ┌ Ringkasan Absen Bulan Ini ┐
 *   ┌ Riwayat Akun & Perangkat ┐
 *
 * Reset sandi / lepas HP / cabut token: Admin SDM & Admin Sub Unit (akun-mobile.bantu).
 * Ubah username & aktif/nonaktif: Admin SDM (akun-mobile.kelola).
 */
export function AkunMobileDetailPage({ userId }: { userId: string }) {
  const { can } = useAuth();
  const canManage = can(ABILITY.mobileAccountManage);
  // Akun yang juga berperan web hanya boleh dibantu pemilik akun.kelola (Admin SDM), demi keamanan.
  const canAssistAbility = can(ABILITY.mobileAccountAssist);
  const canAccountManage = can(ABILITY.accountManage);
  const { data: detail, loading, error, reload } = useLoad(() => akunMobileModule.repository.get(userId), [userId]);
  const [dialog, setDialog] = useState<OpenDialog>("none");
  const [busy, setBusy] = useState(false);

  if (loading) return <PageLoading label="Memuat detail akun..." />;
  if (error || !detail) return <PageError message={error ?? "Akun tidak ditemukan."} />;

  const status = detail.account.status;
  const isInactive = status === "inactive";
  const canAssist = canAssistAbility && (!detail.account.has_web_access || canAccountManage);

  /** Jalankan tindakan tanpa form (cabut token, aktif/nonaktif). */
  async function runSimple(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    try {
      await action();
      toast.success(message);
      setDialog("none");
      reload();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" asChild className="shrink-0 rounded-full">
            <Link href={AKUN_MOBILE_URL} aria-label="Kembali">
              <ChevronLeft />
            </Link>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="typo-h3 text-fg-heading">{detail.employee.name}</h1>
              <Badge variant="info" dot={false}>
                {shortEmploymentStatus(detail.employee.employment_status)}
              </Badge>
              <Badge variant={MOBILE_ACCOUNT_STATUS_TONE[status]}>{MOBILE_ACCOUNT_STATUS_LABEL[status]}</Badge>
            </div>
            <p className="mt-1 typo-body-m text-fg-secondary">
              {[detail.employee.nik && `NIK ${detail.employee.nik}`, detail.employee.position_title, detail.employee.sub_unit_name]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canAssist && !isInactive && (
            <Button variant="outline" onClick={() => setDialog("reset")}>
              <KeyRound />
              Reset Kata Sandi
            </Button>
          )}
          {canManage &&
            (isInactive ? (
              <Button variant="outline" onClick={() => setDialog("toggle-active")}>
                <UserCheck />
                Aktifkan Akun
              </Button>
            ) : (
              <Button variant="outline" className="text-fg-danger" onClick={() => setDialog("toggle-active")}>
                <UserX />
                Nonaktifkan Akun
              </Button>
            ))}
        </div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Pengenal Login</CardTitle>
              <CardDescription>
                Boleh login dengan salah satu pengenal ini + kata sandi. Semua harus unik di antara semua akun.
              </CardDescription>
              {canManage && (
                <CardAction>
                  <Button variant="outline" size="sm" onClick={() => setDialog("username")}>
                    <Pencil />
                    Ubah
                  </Button>
                </CardAction>
              )}
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <InfoPanel>
                <InfoRow label="Email">{detail.account.email}</InfoRow>
                <InfoRow label="NIK">{detail.employee.nik}</InfoRow>
                <InfoRow label="No. Registrasi">{detail.employee.registration_number}</InfoRow>
                <InfoRow label="Username">{detail.account.username}</InfoRow>
              </InfoPanel>
              <p className="typo-body-s text-fg-tertiary">
                Email, NIK, dan No. Registrasi terisi otomatis dari Data Karyawan dan ikut berubah bila data karyawan diubah.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Perangkat Terikat</CardTitle>
              <CardDescription>Satu akun hanya aktif di satu HP. Login dari HP lain ditolak.</CardDescription>
              {canAssist && detail.device && (
                <CardAction className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => setDialog("revoke")}>
                    <Ban />
                    Cabut Token
                  </Button>
                  <Button variant="outline" size="sm" className="text-fg-danger" onClick={() => setDialog("unbind")}>
                    <Unlink />
                    Lepas Ikatan HP
                  </Button>
                </CardAction>
              )}
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {detail.device ? (
                <div className="flex flex-wrap items-center gap-4 rounded-xl bg-subtle p-4">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-surface text-fg-brand">
                    <Smartphone className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="typo-h3 text-fg-heading">{detail.device.name}</p>
                    <p className="typo-body-s text-fg-secondary">
                      {[
                        [detail.device.platform, detail.device.os_version].filter(Boolean).join(" "),
                        `device_id ${detail.device.device_id}`,
                        detail.device.app_version && `App ${detail.device.app_version}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <div className="typo-body-s">
                    <p className="text-fg-tertiary">Terikat sejak</p>
                    <p className="text-fg-primary">{formatDateTime(detail.device.bound_at)}</p>
                  </div>
                  <div className="typo-body-s">
                    <p className="text-fg-tertiary">Sinkron terakhir</p>
                    <p className="text-fg-primary">{detail.device.last_seen_at ? formatDateTime(detail.device.last_seen_at) : "-"}</p>
                  </div>
                </div>
              ) : (
                <p className="rounded-lg border border-dashed border-border p-4 text-center typo-body-s text-fg-tertiary">
                  {status === "awaiting_device" && detail.last_unbound
                    ? `Ikatan ${detail.last_unbound.device_name} dilepas ${formatDateTime(detail.last_unbound.unbound_at)}. Menunggu login dari HP baru.`
                    : "Belum ada HP terikat. Akun terikat otomatis ke HP pertama yang dipakai login."}
                </p>
              )}
              <InfoPanel>
                <InfoRow label="Refresh token">
                  {detail.tokens?.refresh_expires_at
                    ? `Aktif · kedaluwarsa ${formatDate(detail.tokens.refresh_expires_at.slice(0, 10))}`
                    : "Tidak ada token aktif"}
                </InfoRow>
                <InfoRow label="Access token">1 jam (otomatis diperbarui)</InfoRow>
                <InfoRow label="Absen tertunda di HP">
                  {detail.pending_events
                    ? `${detail.pending_events.count} · dilaporkan HP ${formatDateTime(detail.pending_events.reported_at)}`
                    : "Belum ada laporan dari HP"}
                </InfoRow>
                <InfoRow label="Lokasi kerja dikirim ke HP">{detail.cached_locations_count} lokasi</InfoRow>
              </InfoPanel>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Riwayat Akun & Perangkat</CardTitle>
            </CardHeader>
            <CardContent>
              {detail.history.length === 0 ? (
                <p className="py-4 text-center typo-body-s text-fg-tertiary">Belum ada riwayat.</p>
              ) : (
                <Table className="min-w-160">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Waktu</TableHead>
                      <TableHead>Aktivitas</TableHead>
                      <TableHead>Perangkat</TableHead>
                      <TableHead>Oleh</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detail.history.map((item, index) => (
                      <TableRow key={`${item.created_at}-${index}`}>
                        <TableCell className="whitespace-nowrap">{formatDateTime(item.created_at)}</TableCell>
                        <TableCell>
                          {item.label}
                          {item.note && <span className="block typo-body-s text-fg-tertiary">{item.note}</span>}
                        </TableCell>
                        <TableCell>{item.device_name ?? "-"}</TableCell>
                        <TableCell>{item.actor_name ?? "Sistem"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Kemampuan di Aplikasi</CardTitle>
              <CardDescription>Dihitung dari data saat login (tidak disimpan sebagai peran).</CardDescription>
            </CardHeader>
            <CardContent>
              <CapabilityList detail={detail} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Ringkasan Absen Bulan Ini</CardTitle>
            </CardHeader>
            <CardContent>
              <InfoPanel>
                <InfoRow label="Hari hadir">{detail.month_summary.present_days} hari</InfoRow>
                <InfoRow label="Menit telat">{detail.month_summary.late_minutes} menit</InfoRow>
                <InfoRow label="Di luar area">{detail.month_summary.outside_area_count} absen</InfoRow>
                <InfoRow label="Absen bawahan dicatat">{detail.month_summary.subordinate_events_recorded} absen</InfoRow>
              </InfoPanel>
            </CardContent>
          </Card>
        </div>
      </div>

      {dialog === "reset" && (
        <ResetPasswordDialog
          detail={detail}
          onClose={() => {
            setDialog("none");
            reload();
          }}
          onSubmit={async (password) => {
            await akunMobileModule.repository.resetPassword(userId, password);
            toast.success("Kata sandi direset. Ikatan HP dilepas dan token dicabut.");
          }}
        />
      )}
      {dialog === "unbind" && (
        <UnbindDeviceDialog
          detail={detail}
          onClose={() => setDialog("none")}
          onSubmit={async (reason, reasonText) => {
            await akunMobileModule.repository.unbindDevice(userId, reason, reasonText);
            toast.success("Ikatan HP dilepas. Karyawan bisa login dari HP baru.");
            reload();
          }}
        />
      )}
      {dialog === "username" && (
        <UsernameDialog
          detail={detail}
          onClose={() => setDialog("none")}
          onSubmit={async (username) => {
            await akunMobileModule.repository.updateUsername(userId, username);
            toast.success("Username diperbarui");
            reload();
          }}
        />
      )}
      <ConfirmDialog
        open={dialog === "revoke"}
        icon={Ban}
        tone="warning"
        title="Cabut semua token?"
        description="Karyawan harus login ulang di HP-nya. Ikatan HP tetap, jadi login tetap hanya bisa dari HP yang sama."
        confirmLabel={busy ? "Mencabut..." : "Ya, Cabut Token"}
        cancelLabel="Batal"
        onConfirm={() => runSimple(() => akunMobileModule.repository.revokeTokens(userId), "Token dicabut")}
        onCancel={() => setDialog("none")}
      />
      <ConfirmDialog
        open={dialog === "toggle-active"}
        icon={isInactive ? UserCheck : UserX}
        tone={isInactive ? "info" : "warning"}
        title={isInactive ? "Aktifkan akun ini?" : "Nonaktifkan akun ini?"}
        description={
          isInactive
            ? "Karyawan bisa login lagi di aplikasi mobile."
            : "Akun nonaktif tidak bisa login dan langsung keluar dari HP-nya. Riwayat absen tetap tersimpan."
        }
        confirmLabel={busy ? "Menyimpan..." : isInactive ? "Ya, Aktifkan" : "Ya, Nonaktifkan"}
        cancelLabel="Batal"
        onConfirm={() =>
          runSimple(
            () => akunMobileModule.repository.setActive(userId, isInactive),
            isInactive ? "Akun diaktifkan" : "Akun dinonaktifkan",
          )
        }
        onCancel={() => setDialog("none")}
      />
    </div>
  );
}

/** Daftar kemampuan dengan tanda centang / silang. */
function CapabilityList({ detail }: { detail: MobileAccountDetail }) {
  const { capabilities } = detail;
  const items = [
    { label: "Absen untuk diri sendiri", note: "Status Karyawan Casual", on: capabilities.clock_self },
    {
      label: "Absen untuk bawahan",
      note: capabilities.subordinate_count > 0 ? `${capabilities.subordinate_count} bawahan Casual aktif (seluruh keturunan)` : "Tidak punya bawahan Casual",
      on: capabilities.clock_subordinates,
    },
    { label: "Mood & curhat", note: "Sama dengan absen sendiri", on: capabilities.clock_self },
    { label: "Persetujuan pengajuan", note: "Tahap 2 · punya bawahan aktif", on: capabilities.approve },
    { label: "Layanan mandiri", note: "Tahap 2 · upah, lembur, izin & cuti", on: capabilities.self_service },
  ];

  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.label} className="flex items-start gap-2.5">
          {item.on ? (
            <CircleCheck className="mt-0.5 size-4.5 shrink-0 text-fg-brand" />
          ) : (
            <CircleX className="mt-0.5 size-4.5 shrink-0 text-fg-tertiary" />
          )}
          <div>
            <p className={item.on ? "typo-label-m text-fg-heading" : "typo-label-m text-fg-tertiary"}>{item.label}</p>
            <p className="typo-body-s text-fg-tertiary">{item.note}</p>
          </div>
        </li>
      ))}
      {!capabilities.clock_self && !capabilities.clock_subordinates && (
        <li className="flex items-start gap-2.5 rounded-lg bg-subtle p-3 typo-body-s text-fg-secondary">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" />
          Akun ini bisa login, tetapi tidak memiliki fitur absen. Karyawan Tetap & PKWT absen di aplikasi absen khusus.
        </li>
      )}
    </ul>
  );
}
