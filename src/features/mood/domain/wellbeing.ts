/**
 * MOOD & CURHAT: sinyal kesejahteraan dari absen masuk & pulang di aplikasi mobile (PRD 4.10, 8.4).
 * Isi curhat hanya boleh dibaca Admin SDM (ability mood.lihat); setiap pembukaan detail dicatat di log akses.
 * Curhat anonim tidak menyimpan identitas dan waktunya kasar (tanggal + bagian hari).
 */
import type { EmployeeIdentity } from "@/types/api/employee-identity";
import type { PagedResult } from "@/types/api/paged";

import type { MoodValue, NoteStatus } from "./mood-rules";

export type MoodCounts = Record<MoodValue, number>;

export interface WellbeingQuery {
  /** "YYYY-MM-DD" */
  from: string;
  to: string;
  sub_unit_id: string;
  /** "" = semua regu */
  work_group_id: string;
  /** all | clock_in | clock_out */
  event_type: string;
}

export interface WellbeingSummary {
  events_total: number;
  events_with_mood: number;
  dominant: { mood: MoodValue; share: number; change_vs_previous: number } | null;
  notes: {
    total: number;
    anonymous: number;
    named: number;
    // Desain v2 (opsional selama backend lama): jumlah per status.
    new?: number;
    read?: number;
    follow_up?: number;
    done?: number;
  };
  needs_follow_up: { count: number; wants_supervisor_talk: number };
  daily: { date: string; counts: MoodCounts }[];
  by_work_group: { work_group: { id: string; name: string }; sub_unit_name: string; total: number; tired_stress_rate: number }[];

  // --- Desain v2 (prompt backend Bagian E2); opsional supaya backend / mock lama tetap terbaca ---

  /** Absen yang mengisi mood */
  mood_coverage?: {
    rate: number;
    with_mood: number;
    events: number;
    clock_in: number;
    clock_out: number;
    without_mood: number;
    employees: number;
  };
  /** Sebaran mood; `top_change_rate` = selisih poin persen dibanding rentang sebelumnya (null = tidak ada pembanding) */
  mood_distribution?: { top: MoodValue | null; top_rate: number; top_change_rate: number | null; counts: MoodCounts };
  follow_up?: { open: number; by_topic: { label: string; count: number }[]; avg_response_days: number | null };
  /** Mood per hari, dipisah absen masuk & pulang (tombol Masuk + Pulang / Masuk / Pulang dihitung di browser) */
  by_day?: { date: string; clock_in: MoodCounts; clock_out: MoodCounts }[];
}

export interface WellbeingNote {
  id: string;
  received: { date: string; part_of_day: string; time: string | null };
  event_type: "clock_in" | "clock_out";
  /** Identitas pengirim (bentuk Bagian A); null = anonim */
  employee: EmployeeIdentity | null;
  /** Subunit pengirim; tetap ada untuk curhat anonim (untuk rekap) */
  sub_unit_name?: string | null;
  mood: MoodValue | null;
  text: string;
  tags: string[];
  is_anonymous: boolean;
  status: NoteStatus;
  /** Batas tindak lanjut (2 hari kerja) bila "Perlu Tindak Lanjut" */
  due_at: string | null;
}

export interface WellbeingNoteDetail extends WellbeingNote {
  follow_up_owner: { id: string; name: string } | null;
  follow_up_note: string | null;
  access_logs: { user_name: string; action: "opened" | "status_changed" | "note_changed"; created_at: string }[];
}

export interface WellbeingNoteQuery {
  from: string;
  to: string;
  /** Saringan boleh lebih dari satu nilai (curhat lolos bila SALAH SATU cocok); kosong = semua */
  status: string[];
  mood: string[];
  tag: string[];
  /** "1" = anonim, "0" = bernama; dua-duanya / kosong = semua */
  anonymous: string[];
  sub_unit_id: string;
  work_group_id: string;
  search: string;
  page: number;
  per_page: number;
}

export type WellbeingNotePage = PagedResult<WellbeingNote>;

export interface WellbeingNoteUpdate {
  status: NoteStatus;
  follow_up_owner_id: string | null;
  follow_up_note: string;
}
