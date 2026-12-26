"use client";

const ITEMS = [
  "Pengerjaan mahar sekitar 20 hari",
  "Serah barang seserahan paling lambat H-15",
  "Pembayaran penuh dalam 24 jam setelah disetujui",
  "Kuota boks dihitung per tanggal acara",
];

export function ServiceMarquee() {
  const row = ITEMS.join("   •   ");

  return (
    <div
      aria-label="Ketentuan layanan studio"
      className="bg-[#F2EBE1] border-y border-[#B8926A]/35 py-3.5 overflow-hidden select-none group"
    >
      <div className="flex w-max animate-[marqueeScroll_32s_linear_infinite] group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] motion-reduce:animate-none">
        <span className="text-[11px] uppercase tracking-[0.2em] text-[#6E5A4B] font-sans whitespace-nowrap px-6">
          {row} &nbsp;&bull;&nbsp;
        </span>
        <span
          aria-hidden="true"
          className="text-[11px] uppercase tracking-[0.2em] text-[#6E5A4B] font-sans whitespace-nowrap px-6 hidden motion-reduce:hidden sm:inline"
        >
          {row} &nbsp;&bull;&nbsp;
        </span>
      </div>
    </div>
  );
}
