"use server";

import {
  getPublicBoxAvailability,
  type PublicBoxAvailabilityResult,
} from "@/lib/availability";

/**
 * Server Action publik untuk memeriksa ketersediaan boks pada tanggal tertentu.
 * Catatan: Halaman yang memanggil action ini nanti harus bersifat dinamis
 * (tidak di-cache statis) agar hasil kuota selalu mutakhir.
 */
export async function checkBoxAvailability(
  dateInput: string
): Promise<PublicBoxAvailabilityResult> {
  return getPublicBoxAvailability(dateInput);
}
