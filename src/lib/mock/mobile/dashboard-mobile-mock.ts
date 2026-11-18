/**
 * Pengganti backend `GET /dashboard/mobile-summary` selama AUTH_MOCK=true (angka dari mock fitur mobile lain).
 */
import { cookies } from "next/headers";

import { ABILITY } from "@/features/auth/domain/abilities";
import { toDateText } from "@/lib/date";
import { SESSION_COOKIE } from "@/lib/session-cookie";
import type { MobileDashboardSummary } from "@/types/api/dashboard";

import { mockGetUser } from "../auth-mock";
import { success, type MockResult } from "../mock-response";
import { mockMobileAccountSummary } from "./account-mock";
import { mockFlaggedSummary } from "./flagged-mock";
import { mockRequestSummary } from "./request-mock";

export async function mockMobileDashboardSummary(subUnitId: string | null): Promise<MockResult<MobileDashboardSummary>> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const abilities = mockGetUser(token).body.data?.abilities ?? [];
  const period = toDateText(new Date()).slice(0, 7);
  const accounts = mockMobileAccountSummary(subUnitId).body.data;
  const flagged = mockFlaggedSummary(period, subUnitId).body.data;

  return success("Ringkasan absensi mobile", {
    events_this_month: 6482,
    casual_employees: 322,
    self_clock_rate: 87,
    flagged_unreviewed: flagged.outside_area.unreviewed,
    casual_without_account: accounts.casual_without_account,
    pending_verifications: abilities.includes(ABILITY.requestVerify) ? mockRequestSummary(period).body.data.pending_hr : null,
    mood_distribution: abilities.includes(ABILITY.wellbeingView) ? { senang: 36, semangat: 24, biasa: 21, lelah: 13, stres: 6 } : null,
  });
}
