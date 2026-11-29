"use client";

import Link from "next/link";
import { ExternalLink, Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@mestakara/ui/alert";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";

import { InfoPanel, InfoRow } from "@/components/shared/InfoPanel";
import { ABILITY } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";

import type { EmployeeProfileResource } from "../../domain/employee";
import { MOBILE_ACCOUNT_LABEL, MOBILE_ACCOUNT_TONE } from "../MobileAccountBadge";

/**
 * Tab AKUN MOBILE di detail karyawan (desain figcraft "Data Karyawan – Detail (Akun Mobile)"):
 * ringkasan akun aplikasi mobile; pengelolaan lengkap ada di menu Akun & Perangkat.
 */
export function MobileAccountTab({ employee }: { employee: EmployeeProfileResource }) {
  const { can } = useAuth();
  const account = employee.mobile_account ?? null;
  const isCasual = employee.employment_status === "Karyawan Casual";

  return (
    <div className="flex flex-col gap-4">
      {!isCasual && (
        <Alert variant="info">
          <Info />
          <AlertTitle>Tidak ada fitur absen untuk akun ini</AlertTitle>
          <AlertDescription>
            {employee.employment_status} dapat login di aplikasi Mestakara HR. Fitur absen sendiri hanya untuk Karyawan Casual;
            absen bawahan & persetujuan tersedia bila punya bawahan Casual.
          </AlertDescription>
        </Alert>
      )}
      <InfoPanel>
        <InfoRow label="Status Akun">
          <Badge variant={MOBILE_ACCOUNT_TONE[account?.status ?? "none"]}>{MOBILE_ACCOUNT_LABEL[account?.status ?? "none"]}</Badge>
        </InfoRow>
        <InfoRow label="Pengenal login">
          {[employee.nik && `NIK ${employee.nik}`, employee.email, employee.registration_number && `No. Reg ${employee.registration_number}`]
            .filter(Boolean)
            .join(" · ")}
        </InfoRow>
        <InfoRow label="Perangkat terikat">{account?.device_name}</InfoRow>
      </InfoPanel>
      {can(ABILITY.mobileAccountView) && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={account ? `/dashboard/akun-perangkat/${account.id}` : "/dashboard/akun-perangkat"}>
              <ExternalLink />
              {account ? "Buka di Akun & Perangkat" : "Buat lewat Akun & Perangkat"}
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
