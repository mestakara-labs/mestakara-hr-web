import type { ReactNode } from "react";
import { BriefcaseBusiness, Mail, Phone, UserRound, Wallet } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";

import { InfoChip, InfoNote, InfoPanel, InfoRow } from "@/components/shared/InfoPanel";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { emailLink, phoneLink, whatsAppLink } from "@/lib/contact-links";
import { formatDate, getAgeInMonths } from "@/lib/date";
import type { EmployeeProfileResource } from "../../domain/employee";

/**
 * Tab BIODATA di detail karyawan (desain figcraft "Data Karyawan – Detail (Biodata)"): empat kotak info.
 *
 *   [Data Pribadi]            No. KTP, Jenis Kelamin, Tempat/Tgl Lahir (+ usia), Agama, Status Perkawinan (+ jumlah batih)
 *   [Data Kepegawaian]        Status Karyawan, NIK, No. Registrasi, Tanggal Masuk (+ masa kerja)
 *   [Keuangan & Penempatan]   Rekening Bank, Cost Center (yang berlaku; riwayatnya di tab Rekening & Cost Center)
 *   [Kontak & Alamat]         Telepon, WhatsApp, Email (bisa diklik), Alamat
 *
 * Layar lebar: dua kolom (Pribadi + Keuangan di kiri, Kepegawaian + Kontak di kanan). Layar kecil: satu kolom.
 */
export function BiodataTab({ employee }: { employee: EmployeeProfileResource }) {
  const familyCount = employee.family_members.length;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <div className="flex flex-col gap-5">
        <InfoPanel icon={UserRound} title="Data Pribadi" description="Identitas sesuai KTP">
          <InfoRow label="No. KTP">{employee.ktp_number && <span className="tabular-nums">{groupDigits(employee.ktp_number)}</span>}</InfoRow>
          <InfoRow label="Jenis Kelamin">{employee.gender}</InfoRow>
          <InfoRow label="Tempat, Tanggal Lahir">
            {(employee.birth_place || employee.birth_date) && (
              <>
                {[employee.birth_place, formatDate(employee.birth_date)].filter(Boolean).join(", ")}
                {employee.birth_date && <InfoChip>{shortMonths(getAgeInMonths(employee.birth_date))}</InfoChip>}
              </>
            )}
          </InfoRow>
          <InfoRow label="Agama">{employee.religion}</InfoRow>
          <InfoRow label="Status Perkawinan">
            {employee.marital_status && (
              <>
                {employee.marital_status}
                {familyCount > 0 && <InfoChip>{familyCount} anggota batih</InfoChip>}
              </>
            )}
          </InfoRow>
        </InfoPanel>

        <InfoPanel icon={Wallet} title="Keuangan & Penempatan" description="Rekening gaji & cost center">
          <InfoRow label="Rekening Bank">
            {employee.bank_account && (
              <span className="flex items-center gap-3">
                <span className="flex h-8 min-w-10 shrink-0 items-center justify-center rounded-md bg-navy-700 px-2 typo-label-s text-white">
                  {employee.bank_account.bank_name}
                </span>
                <span className="min-w-0">
                  <span className="block tabular-nums">{groupDigits(employee.bank_account.account_number)}</span>
                  <InfoNote>a.n. {employee.bank_account.account_holder}</InfoNote>
                </span>
              </span>
            )}
          </InfoRow>
          <InfoRow label="Cost Center">
            {employee.cost_center && (
              <span className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-navy-50 px-2 py-0.5 typo-label-m text-fg-link">{employee.cost_center.code}</span>
                {employee.cost_center.name}
              </span>
            )}
          </InfoRow>
        </InfoPanel>
      </div>

      <div className="flex flex-col gap-5">
        <InfoPanel icon={BriefcaseBusiness} title="Data Kepegawaian" description="Nomor induk & status kerja">
          <InfoRow label="Status Karyawan">
            {employee.employment_status && <Badge variant="success">{employee.employment_status}</Badge>}
          </InfoRow>
          <InfoRow label="NIK Karyawan">{employee.nik}</InfoRow>
          <InfoRow label="No. Registrasi">{employee.registration_number}</InfoRow>
          <InfoRow label="Tanggal Masuk">
            {employee.hire_date && (
              <>
                {formatDate(employee.hire_date)}
                {/* Masa kerja dari server: masa nonaktif tidak dihitung */}
                <InfoChip>{shortMonths(employee.service_months)}</InfoChip>
              </>
            )}
          </InfoRow>
        </InfoPanel>

        <InfoPanel icon={Phone} title="Kontak & Alamat" description="Saluran komunikasi & domisili">
          <InfoRow label="No. Telepon">
            {employee.phone && <ContactLink href={phoneLink(employee.phone)} icon={<Phone />}>{employee.phone}</ContactLink>}
          </InfoRow>
          {/* WhatsApp kosong ditulis "-" (tidak diganti nomor telepon) */}
          <InfoRow label="No. WhatsApp">
            {employee.whatsapp && (
              <ContactLink href={whatsAppLink(employee.whatsapp)} icon={<WhatsAppIcon />} external>
                {employee.whatsapp}
              </ContactLink>
            )}
          </InfoRow>
          <InfoRow label="Email">
            {employee.email && <ContactLink href={emailLink(employee.email)} icon={<Mail />}>{employee.email}</ContactLink>}
          </InfoRow>
          <InfoRow label="Alamat">{employee.address}</InfoRow>
        </InfoPanel>
      </div>
    </div>
  );
}

/** Link kontak berikon, mis. "📞 0812-3456-7890". */
function ContactLink({
  href,
  icon,
  external = false,
  children,
}: {
  href: string;
  icon: ReactNode;
  /** true = buka di tab baru (WhatsApp) */
  external?: boolean;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="inline-flex max-w-full items-center gap-2 text-fg-link hover:underline [&_svg]:size-4 [&_svg]:shrink-0"
    >
      {icon}
      <span className="min-w-0 break-all">{children}</span>
    </a>
  );
}

/** Angka panjang dikelompokkan per 4 supaya mudah dibaca: "3213261101770008" -> "3213 2611 0177 0008". */
function groupDigits(value: string): string {
  return /^\d+$/.test(value) ? value.replace(/(\d{4})(?=\d)/g, "$1 ") : value;
}

/** Lama waktu ringkas untuk chip: 650 -> "54 thn 2 bln", 648 -> "54 thn", 5 -> "5 bln". */
function shortMonths(totalMonths: number): string {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (years === 0) return `${months} bln`;
  return months === 0 ? `${years} thn` : `${years} thn ${months} bln`;
}
