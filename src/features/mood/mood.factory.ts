/**
 * PERAKIT FITUR MOOD & CURHAT.
 *
 *   httpClient ──► createWellbeingApiRepository ──► moodModule.repository
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createWellbeingApiRepository } from "./data/wellbeing-api-repository";

export function createMoodModule(http: HttpClient) {
  return {
    repository: createWellbeingApiRepository(http),
  };
}

export const moodModule = createMoodModule(httpClient);
