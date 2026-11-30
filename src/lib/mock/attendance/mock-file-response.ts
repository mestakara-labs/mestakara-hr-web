/**
 * Respons UNDUHAN FILE dari mock (bukan JSON), mis. contoh file finger print atau file asli yang diunggah.
 * Nama file dikirim lewat Content-Disposition supaya apiDownload di browser memakainya.
 */
import { NextResponse } from "next/server";

import type { MockFile } from "./fingerprint-conversion-mock";

export function toFileResponse(file: MockFile) {
  return new NextResponse(file.bytes, {
    status: 200,
    headers: {
      "Content-Type": file.content_type,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.file_name)}`,
    },
  });
}
