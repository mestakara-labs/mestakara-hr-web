/**
 * KONTRAK DATA MOOD & CURHAT (khusus Admin SDM).
 *
 *   Presentation ──► WellbeingRepository (di sini) ◄── wellbeing-api-repository
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  WellbeingNoteDetail,
  WellbeingNotePage,
  WellbeingNoteQuery,
  WellbeingNoteUpdate,
  WellbeingQuery,
  WellbeingSummary,
} from "./wellbeing";

export interface WellbeingRepository {
  summary(query: WellbeingQuery): Promise<WellbeingSummary>;
  /** Daftar curhat (dihalamankan server). Membuka daftar TIDAK dicatat di log akses. */
  listNotes(query: WellbeingNoteQuery): Promise<WellbeingNotePage>;
  /** Detail satu curhat — server mencatat "dibuka" di log akses. */
  getNote(id: string): Promise<WellbeingNoteDetail>;
  updateNote(id: string, payload: WellbeingNoteUpdate): Promise<ApiResponse<WellbeingNoteDetail>>;
}
