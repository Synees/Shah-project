"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface MonthlyRevenuePoint {
  monthKey: string;
  label: string;
  mahar: number;
  seserahan: number;
  ongkir: number;
  orderCount: number;
}

export interface DailyRevenuePoint {
  dateKey: string;
  monthKey: string;
  label: string;
  mahar: number;
  seserahan: number;
  ongkir: number;
  orderCount: number;
}

export interface BoxQuotaDatePoint {
  dateStr: string;
  label: string;
  boxes: Array<{
    name: string;
    used: number;
    remaining: number;
  }>;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatCompactRupiah(value: number): string {
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    return `Rp ${Number.isInteger(jt) ? jt : jt.toFixed(1)} jt`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)} rb`;
  }
  return `Rp ${value}`;
}

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
}

export function AnimatedRupiah({ value }: { value: number }) {
  const prefersReduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (prefersReduced || value <= 0) {
      return;
    }

    let rafId = 0;
    const duration = 600;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, prefersReduced]);

  return <>{formatRupiah(prefersReduced || value <= 0 ? value : display)}</>;
}

interface RevenueTooltipProps {
  active?: boolean;
  payload?: Array<{
    dataKey?: string;
    value?: number;
    payload?: MonthlyRevenuePoint;
  }>;
  label?: string;
}

function RevenueTooltip({ active, payload, label }: RevenueTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const total = point.mahar + point.seserahan + point.ongkir;

  return (
    <div className="bg-[#FAF7F2] border border-[#B8926A]/45 rounded-xl p-3 shadow-[var(--shadow-soft)] text-xs font-sans space-y-1.5 min-w-[190px]">
      <div className="flex items-center justify-between border-b border-[#B8926A]/25 pb-1">
        <span className="font-semibold text-[#4E3626]">{label}</span>
        <span className="text-[11px] text-[#8A6A3F] tabular-nums">
          {point.orderCount} pesanan
        </span>
      </div>
      <div className="space-y-1 text-[#2B211A]">
        <div className="flex justify-between gap-4">
          <span className="text-[#6E5A4B]">Mahar</span>
          <span className="tabular-nums font-medium">
            {formatRupiah(point.mahar)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#6E5A4B]">Seserahan</span>
          <span className="tabular-nums font-medium">
            {formatRupiah(point.seserahan)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#6E5A4B]">Ongkir</span>
          <span className="tabular-nums font-medium">
            {formatRupiah(point.ongkir)}
          </span>
        </div>
      </div>
      <div className="flex justify-between gap-4 pt-1 border-t border-[#B8926A]/25 font-semibold text-[#4E3626]">
        <span>Total</span>
        <span className="tabular-nums">{formatRupiah(total)}</span>
      </div>
    </div>
  );
}

interface QuotaTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: { name: string; used: number; remaining: number };
  }>;
}

function QuotaTooltip({ active, payload }: QuotaTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="bg-[#FAF7F2] border border-[#B8926A]/45 rounded-xl p-3 shadow-[var(--shadow-soft)] text-xs font-sans space-y-1">
      <p className="font-semibold text-[#4E3626]">{item.name}</p>
      <p className="text-[#2B211A] tabular-nums">Terpakai: {item.used} unit</p>
      <p className="text-[#6E5A4B] tabular-nums">Sisa: {item.remaining} unit</p>
    </div>
  );
}

export function AdminRevenueChart({
  data,
  dailyData = [],
}: {
  data: MonthlyRevenuePoint[];
  dailyData?: DailyRevenuePoint[];
}) {
  const prefersReduced = usePrefersReducedMotion();
  const [viewMode, setViewMode] = useState<"monthly" | "daily">("monthly");
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(
    data[data.length - 1]?.monthKey ?? ""
  );

  const selectedMonthLabel =
    data.find((m) => m.monthKey === selectedMonthKey)?.label ?? "";

  const activeData: Array<{
    label: string;
    mahar: number;
    seserahan: number;
    ongkir: number;
    orderCount: number;
  }> =
    viewMode === "monthly"
      ? data
      : dailyData.filter((d) => d.monthKey === selectedMonthKey);

  const periodTotal = activeData.reduce(
    (sum, d) => sum + d.mahar + d.seserahan + d.ongkir,
    0
  );

  return (
    <section className="border border-[#B8926A]/35 bg-[#FAF7F2] rounded-2xl shadow-[var(--shadow-soft)] overflow-hidden">
      <div className="px-6 py-5 border-b border-[#B8926A]/30 bg-[#F2EBE1]/55 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#8A6A3F] font-sans">
            Tren Finansial
          </p>
          <h2 className="font-heading text-2xl text-[#4E3626] mt-0.5">
            {viewMode === "monthly"
              ? "Pendapatan 6 Bulan"
              : `Pendapatan Harian (${selectedMonthLabel})`}
          </h2>
        </div>

        <div className="flex items-end justify-between sm:justify-end gap-4">
          <div className="inline-flex items-center border border-[#B8926A]/40 bg-[#FAF7F2] rounded-full p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("monthly")}
              className={`px-3 py-1 text-[10px] uppercase tracking-[0.12em] font-sans rounded-full transition-colors cursor-pointer ${
                viewMode === "monthly"
                  ? "bg-[#4E3626] text-white font-medium"
                  : "text-[#6E5A4B] hover:text-[#2B211A]"
              }`}
            >
              6 Bulan
            </button>
            <button
              type="button"
              onClick={() => setViewMode("daily")}
              className={`px-3 py-1 text-[9px] uppercase tracking-[0.12em] font-sans rounded-full transition-colors cursor-pointer ${
                viewMode === "daily"
                  ? "bg-[#4E3626] text-white font-medium"
                  : "text-[#6E5A4B] hover:text-[#2B211A]"
              }`}
            >
              Per Hari
            </button>
          </div>

          <div className="sm:text-right">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
              {viewMode === "monthly"
                ? "Total 6 Bulan"
                : `Total ${selectedMonthLabel}`}
            </p>
            <p className="font-heading text-2xl text-[#2B211A] tabular-nums">
              {formatRupiah(periodTotal)}
            </p>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-4">
        {viewMode === "daily" && data.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {data.map((m) => {
              const isSelected = m.monthKey === selectedMonthKey;
              return (
                <button
                  key={m.monthKey}
                  type="button"
                  onClick={() => setSelectedMonthKey(m.monthKey)}
                  className={`px-3 py-1 text-[11px] font-sans rounded-full border transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#4E3626] border-[#4E3626] text-white font-medium"
                      : "bg-[#F2EBE1]/60 border-[#B8926A]/35 text-[#4E3626] hover:border-[#4E3626]"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-4 text-[11px] font-sans text-[#6E5A4B]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#4E3626] rounded-[2px]" />
            Mahar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#B8926A] rounded-[2px]" />
            Seserahan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#D9C7B0] rounded-[2px]" />
            Ongkir
          </span>
        </div>

        <div className="w-full min-w-0 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={activeData}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              barCategoryGap="24%"
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#B8926A"
                strokeOpacity={0.2}
                vertical={false}
              />
              <XAxis
                dataKey="label"
                interval={viewMode === "daily" ? 0 : "preserveEnd"}
                tickFormatter={(val: string) =>
                  viewMode === "daily"
                    ? Number(val) % 2 === 0
                      ? val
                      : ""
                    : val
                }
                tick={{ fill: "#6E5A4B", fontSize: 11 }}
                axisLine={{ stroke: "#B8926A", strokeOpacity: 0.35 }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={formatCompactRupiah}
                tick={{ fill: "#6E5A4B", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={64}
              />
              <Tooltip
                content={<RevenueTooltip />}
                cursor={{ fill: "#F2EBE1", opacity: 0.5 }}
              />
              <Bar
                dataKey="mahar"
                stackId="rev"
                fill="#4E3626"
                maxBarSize={42}
                isAnimationActive={!prefersReduced}
                animationDuration={650}
                animationEasing="ease-out"
              />
              <Bar
                dataKey="seserahan"
                stackId="rev"
                fill="#B8926A"
                maxBarSize={42}
                isAnimationActive={!prefersReduced}
                animationDuration={650}
                animationEasing="ease-out"
              />
              <Bar
                dataKey="ongkir"
                stackId="rev"
                fill="#D9C7B0"
                maxBarSize={42}
                radius={[4, 4, 0, 0]}
                isAnimationActive={!prefersReduced}
                animationDuration={650}
                animationEasing="ease-out"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Ringkasan untuk pembaca layar */}
      <table className="sr-only">
        <thead>
          <tr>
            <th>Bulan</th>
            <th>Mahar</th>
            <th>Seserahan</th>
            <th>Ongkir</th>
            <th>Jumlah Pesanan</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.monthKey}>
              <td>{d.label}</td>
              <td>{formatRupiah(d.mahar)}</td>
              <td>{formatRupiah(d.seserahan)}</td>
              <td>{formatRupiah(d.ongkir)}</td>
              <td>{d.orderCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function AdminBoxQuotaChart({ dates }: { dates: BoxQuotaDatePoint[] }) {
  const prefersReduced = usePrefersReducedMotion();
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (dates.length === 0) {
    return (
      <section className="border border-[#B8926A]/35 bg-[#FAF7F2] rounded-2xl shadow-[var(--shadow-soft)] p-6 space-y-2">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#8A6A3F] font-sans">
          Alokasi Jadwal
        </p>
        <h2 className="font-heading text-2xl text-[#4E3626]">Kuota Boks</h2>
        <p className="text-xs text-[#6E5A4B] font-sans py-6 text-center">
          Belum ada pesanan aktif mendatang yang mengunci kuota boks.
        </p>
      </section>
    );
  }

  const activePoint = dates[selectedIndex] ?? dates[0];
  const totalUsed = activePoint.boxes.reduce((sum, b) => sum + b.used, 0);
  const totalCap = activePoint.boxes.reduce(
    (sum, b) => sum + b.used + b.remaining,
    0
  );

  return (
    <section className="border border-[#B8926A]/35 bg-[#FAF7F2] rounded-2xl shadow-[var(--shadow-soft)] overflow-hidden">
      <div className="px-6 py-5 border-b border-[#B8926A]/30 bg-[#F2EBE1]/55 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#8A6A3F] font-sans">
            Alokasi Jadwal
          </p>
          <h2 className="font-heading text-2xl text-[#4E3626] mt-0.5">
            Kuota Boks
          </h2>
          <p className="text-xs text-[#6E5A4B] font-sans">
            Tanggal acara: {activePoint.label}
          </p>
        </div>

        <div className="sm:text-right">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
            Terpakai
          </p>
          <p className="font-heading text-2xl text-[#2B211A] tabular-nums">
            {totalUsed} / {totalCap} unit
          </p>
        </div>
      </div>

      <div className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Pill pemilih tanggal acara mendatang */}
          <div className="flex flex-wrap items-center gap-2">
            {dates.map((d, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={d.dateStr}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`px-3 py-1 text-[11px] font-sans rounded-full border transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#4E3626] border-[#4E3626] text-white font-medium"
                      : "bg-[#F2EBE1]/60 border-[#B8926A]/35 text-[#4E3626] hover:border-[#4E3626]"
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-4 text-[11px] font-sans text-[#6E5A4B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#4E3626] rounded-[2px]" />
              Terpakai
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#EAE0D2] border border-[#B8926A]/40 rounded-[2px]" />
              Sisa
            </span>
          </div>
        </div>

        <div className="w-full min-w-0 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={activePoint.boxes}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              barCategoryGap="24%"
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#B8926A"
                strokeOpacity={0.2}
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: "#6E5A4B", fontSize: 11 }}
                axisLine={{ stroke: "#B8926A", strokeOpacity: 0.35 }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "#6E5A4B", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={36}
              />
              <Tooltip
                content={<QuotaTooltip />}
                cursor={{ fill: "#F2EBE1", opacity: 0.5 }}
              />
              <Bar
                dataKey="used"
                stackId="quota"
                fill="#4E3626"
                maxBarSize={42}
                isAnimationActive={!prefersReduced}
                animationDuration={650}
                animationEasing="ease-out"
              />
              <Bar
                dataKey="remaining"
                stackId="quota"
                fill="#EAE0D2"
                maxBarSize={42}
                radius={[4, 4, 0, 0]}
                isAnimationActive={!prefersReduced}
                animationDuration={650}
                animationEasing="ease-out"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Ringkasan untuk pembaca layar */}
      <table className="sr-only">
        <thead>
          <tr>
            <th>Tipe Boks</th>
            <th>Terpakai</th>
            <th>Sisa</th>
          </tr>
        </thead>
        <tbody>
          {activePoint.boxes.map((b) => (
            <tr key={b.name}>
              <td>{b.name}</td>
              <td>{b.used} unit</td>
              <td>{b.remaining} unit</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
