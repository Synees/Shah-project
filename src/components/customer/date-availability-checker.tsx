"use client";

import { useState, useTransition } from "react";
import { Calendar, CheckCircle2, XCircle } from "lucide-react";
import { checkBoxAvailability } from "@/app/actions/availability";
import type { PublicBoxAvailabilityItem } from "@/lib/availability";

interface DateAvailabilityCheckerProps {
  defaultDate?: string;
  minDate?: string;
  maxDate?: string;
  compact?: boolean;
}

export function DateAvailabilityChecker({
  defaultDate = "",
  minDate,
  maxDate,
  compact = false,
}: DateAvailabilityCheckerProps) {
  const [dateInput, setDateInput] = useState(defaultDate);
  const [boxes, setBoxes] = useState<PublicBoxAvailabilityItem[] | null>(null);
  const [checkedDate, setCheckedDate] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCheck(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!dateInput) {
      setBoxes(null);
      setCheckedDate(null);
      setError("Silakan pilih tanggal acara terlebih dahulu.");
      return;
    }

    startTransition(async () => {
      const res = await checkBoxAvailability(dateInput);
      if (res.ok) {
        setBoxes(res.boxes);
        setCheckedDate(res.date);
        setError(null);
      } else {
        setBoxes(null);
        setCheckedDate(null);
        setError(res.error);
      }
    });
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCheck}
        className="flex flex-col sm:flex-row sm:items-end gap-4"
      >
        <div className="flex-1 space-y-1.5">
          <label
            htmlFor="availability-event-date"
            className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans"
          >
            Tanggal Acara Pernikahan
          </label>
          <div className="flex items-center gap-3 h-11 bg-[#FAF7F2] border border-[#B8926A]/45 rounded-full px-4 transition-colors focus-within:border-[#4E3626] focus-within:ring-2 focus-within:ring-[#B8926A]/35">
            <Calendar className="w-4 h-4 text-[#8A6A3F] flex-shrink-0" aria-hidden="true" />
            <input
              id="availability-event-date"
              type="date"
              min={minDate}
              max={maxDate}
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="w-full bg-transparent text-sm text-[#2B211A] outline-none font-sans tabular-nums"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center gap-2 h-11 px-6 bg-[#4E3626] hover:bg-[#2B211A] disabled:bg-[#B8926A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
          {isPending ? "Memeriksa..." : "Periksa Ketersediaan"}
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="text-xs text-red-700 bg-red-50 border-l-2 border-red-400 p-3 font-sans"
        >
          {error}
        </p>
      )}

      {boxes && checkedDate && (
        <div className="space-y-3">
          <p className="text-xs text-[#6E5A4B] font-sans">
            Ketersediaan boks untuk tanggal{" "}
            <span className="font-medium text-[#2B211A] tabular-nums">
              {checkedDate}
            </span>
            :
          </p>

          {boxes.length === 0 ? (
            <p className="text-xs text-[#7B5841] font-sans py-4 border border-[#B8926A]/35 px-4 bg-[#FAF7F2] rounded-3xl">
              Belum ada tipe boks yang terdaftar di studio.
            </p>
          ) : (
            <div
              className={`grid grid-cols-1 ${
                compact ? "sm:grid-cols-1" : "sm:grid-cols-3"
              } border border-[#B8926A]/35 divide-y ${
                compact ? "" : "sm:divide-y-0 sm:divide-x"
              } divide-[#B8926A]/35 bg-[#FAF7F2] rounded-3xl shadow-[var(--shadow-soft)] overflow-hidden`}
            >
              {boxes.map((box) => (
                <div
                  key={box.boxTypeId}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#2B211A] font-sans truncate">
                      {box.name}
                    </p>
                    <p className="text-xs text-[#6E5A4B] font-sans tabular-nums mt-0.5">
                      Tersisa {box.remaining} dari {box.totalQuota} unit
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] font-sans border rounded-full flex-shrink-0 ${
                      box.isAvailable
                        ? "bg-[#F2EBE1] border-[#B8926A]/50 text-[#4E3626]"
                        : "bg-stone-100 border-stone-300 text-stone-500"
                    }`}
                  >
                    {box.isAvailable ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-[#4E3626]" />
                        Tersedia
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3 h-3 text-stone-500" />
                        Penuh
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
