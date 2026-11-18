/**
 * ISIAN FORM BIDANG: isian awal dan pemeriksaan di browser.
 *
 * Isian form sama persis dengan yang dikirim ke server (DivisionPayload),
 * jadi tidak perlu fungsi pengubah (toPayload).
 * Aturan lengkapnya (mis. kode tidak boleh kembar) diperiksa lagi oleh server.
 */
import { requireText } from "@/lib/validation";

import type { DivisionPayload, DivisionResource } from "../domain/division";

/** Isian awal: kosong untuk bidang baru, atau data lama untuk edit. */
export function initialValues(division?: DivisionResource): DivisionPayload {
  return {
    code: division?.code ?? "",
    name: division?.name ?? "",
    description: division?.description ?? "",
  };
}

/** Pemeriksaan di browser sebelum dikirim. */
export function validateBidangForm(form: DivisionPayload) {
  return {
    code: requireText(form.code, "Kode"),
    name: requireText(form.name, "Nama Bidang"),
  };
}
