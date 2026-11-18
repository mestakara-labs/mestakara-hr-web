"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardCheck, Flag, Smartphone, UserX } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";

import { DashboardSection } from "@/components/shared/dashboard/DashboardSection";
import { ABILITY } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { MOODS } from "@/features/mood";
import { useLoad } from "@/hooks/useLoad";

import { dashboardModule } from "../dashboard.factory";

/**
 * Bagian ABSENSI MOBILE & KESEJAHTERAAN (desain figcraft Dasbor, "Baru"): pemakaian absen mobile,
 * absen bertanda, akun, verifikasi, dan sebaran mood bulan berjalan. Tiap angka menautkan ke menunya.
 * Hanya tampil untuk akun yang boleh membuka salah satu menu mobile; gagal dimuat = bagian ini disembunyikan.
 */
export function MobileSection() {
  const { can } = useAuth();
  const visible = can(ABILITY.flaggedAttendanceReview) || can(ABILITY.mobileAccountView);
  const { data } = useLoad(() => (visible ? dashboardModule.repository.getMobileSummary() : Promise.resolve(null)), [visible]);
  if (!visible || !data) return null;

  const moodTotal = data.mood_distribution ? MOODS.reduce((sum, mood) => sum + data.mood_distribution![mood.value], 0) : 0;

  return (
    <DashboardSection
      eyebrow="Baru"
      title="Absensi Mobile & Kesejahteraan"
      description="Dari aplikasi Mestakara HR mobile bulan ini: pemakaian absen mobile, absen bertanda, akun, dan mood karyawan Casual."
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatLink
          icon={Smartphone}
          title="Absen Mobile Bulan Ini"
          value={data.events_this_month.toLocaleString("id-ID")}
          note={`${Math.round(data.self_clock_rate)}% dari ${data.casual_employees} karyawan Casual absen mandiri`}
          href={can(ABILITY.attendanceLocationManage) ? "/dashboard/jadwal/lokasi-absen" : null}
        />
        <StatLink
          icon={Flag}
          title="Absen Bertanda Belum Ditinjau"
          value={data.flagged_unreviewed}
          note="di luar area, offline, oleh atasan"
          href={can(ABILITY.flaggedAttendanceReview) ? "/dashboard/absensi-mobile/bertanda" : null}
        />
        <StatLink
          icon={UserX}
          title="Casual Tanpa Akun Mobile"
          value={data.casual_without_account}
          note="belum bisa absen mandiri"
          href={can(ABILITY.mobileAccountView) ? "/dashboard/akun-mobile" : null}
        />
        {data.pending_verifications !== null && (
          <StatLink
            icon={ClipboardCheck}
            title="Menunggu Verifikasi SDM"
            value={data.pending_verifications}
            note="izin, cuti, lembur, dinas luar"
            href="/dashboard/absensi-mobile/pengajuan"
          />
        )}
      </div>

      {data.mood_distribution && moodTotal > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Sebaran Mood Bulan Ini</CardTitle>
            <CardDescription>Dari absen masuk & pulang yang mengisi mood.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex h-4 overflow-hidden rounded-full bg-muted" role="img" aria-label={MOODS.map((mood) => `${mood.label} ${data.mood_distribution![mood.value]}`).join(", ")}>
              {MOODS.map((mood) => (
                <div key={mood.value} style={{ width: `${(data.mood_distribution![mood.value] / moodTotal) * 100}%`, backgroundColor: mood.color }} />
              ))}
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 typo-body-s text-fg-secondary">
              {MOODS.map((mood) => (
                <li key={mood.value} className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: mood.color }} aria-hidden />
                  {mood.label} {Math.round((data.mood_distribution![mood.value] / moodTotal) * 100)}%
                </li>
              ))}
            </ul>
            {can(ABILITY.wellbeingView) && (
              <Link href="/dashboard/absensi-mobile/mood" className="inline-flex items-center gap-1 typo-label-m text-fg-link hover:underline">
                Buka Mood & Curhat <ArrowRight className="size-4" />
              </Link>
            )}
          </CardContent>
        </Card>
      )}
    </DashboardSection>
  );
}

function StatLink({
  icon: Icon,
  title,
  value,
  note,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: ReactNode;
  note: string;
  href: string | null;
}) {
  const body = (
    <Card className={href ? "h-full transition-colors hover:border-brand" : "h-full"}>
      <CardContent className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-fg-brand">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="typo-label-m text-fg-secondary">{title}</p>
          <p className="typo-h2 text-fg-heading tabular-nums">{value}</p>
          <p className="typo-body-s text-fg-tertiary">{note}</p>
        </div>
      </CardContent>
    </Card>
  );
  return href ? (
    <Link href={href} className="block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-focus">
      {body}
    </Link>
  ) : (
    body
  );
}
