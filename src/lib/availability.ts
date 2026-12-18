import { getBoxQuotaByDate } from "@/lib/quota";
import { formatPureDate, getTodayPureDate, parsePureDate } from "@/lib/time";

export const MAX_BOOKING_MONTHS_AHEAD = 18;

export function getBookingDateBoundsWIB(): { minDate: string; maxDate: string } {
  const todayWIB = getTodayPureDate();
  const maxDate = new Date(
    Date.UTC(
      todayWIB.getUTCFullYear(),
      todayWIB.getUTCMonth() + MAX_BOOKING_MONTHS_AHEAD,
      todayWIB.getUTCDate(),
      0,
      0,
      0,
      0
    )
  );
  return {
    minDate: formatPureDate(todayWIB),
    maxDate: formatPureDate(maxDate),
  };
}

export interface PublicBoxAvailabilityItem {
  boxTypeId: string;
  name: string;
  totalQuota: number;
  remaining: number;
  isAvailable: boolean;
}

export type PublicBoxAvailabilityResult =
  | {
      ok: true;
      date: string;
      boxes: PublicBoxAvailabilityItem[];
    }
  | {
      ok: false;
      error: string;
    };

const DATE_FORMAT_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Mengambil ketersediaan kuota boks publik untuk satu tanggal acara (YYYY-MM-DD).
 * Catatan: Halaman yang memanggil fungsi atau action ini nanti wajib bersifat dinamis
 * (tidak di-cache statis, mis. menggunakan `connection()` / `noStore()` atau `auth()`).
 */
export async function getPublicBoxAvailability(
  dateInput: string
): Promise<PublicBoxAvailabilityResult> {
  if (typeof dateInput !== "string" || !DATE_FORMAT_REGEX.test(dateInput.trim())) {
    return {
      ok: false,
      error: "Format tanggal tidak valid. Gunakan format YYYY-MM-DD.",
    };
  }

  const trimmed = dateInput.trim();
  const parsedDate = parsePureDate(trimmed);

  // Pastikan tanggal kalender valid (mis. mencegah 2026-02-30)
  if (Number.isNaN(parsedDate.getTime()) || formatPureDate(parsedDate) !== trimmed) {
    return {
      ok: false,
      error: "Tanggal yang dipilih tidak valid.",
    };
  }

  const todayWIB = getTodayPureDate();
  if (parsedDate.getTime() <= todayWIB.getTime()) {
    return {
      ok: false,
      error: "Tanggal acara harus setelah hari ini.",
    };
  }

  const maxDate = new Date(
    Date.UTC(
      todayWIB.getUTCFullYear(),
      todayWIB.getUTCMonth() + MAX_BOOKING_MONTHS_AHEAD,
      todayWIB.getUTCDate(),
      0,
      0,
      0,
      0
    )
  );

  if (parsedDate.getTime() > maxDate.getTime()) {
    return {
      ok: false,
      error: `Tanggal acara maksimal ${MAX_BOOKING_MONTHS_AHEAD} bulan dari hari ini.`,
    };
  }

  // getBoxQuotaByDate menjalankan sweepExpiredOrders lebih dulu lalu menghitung kuota
  const report = await getBoxQuotaByDate(trimmed);

  return {
    ok: true,
    date: report.date,
    boxes: report.boxes.map((box) => ({
      boxTypeId: box.boxTypeId,
      name: box.name,
      totalQuota: box.totalQuota,
      remaining: box.remainingQuota,
      isAvailable: box.isAvailable,
    })),
  };
}
