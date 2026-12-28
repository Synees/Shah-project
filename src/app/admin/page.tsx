import { requireAdmin } from "@/lib/auth-guards";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { OrderStatus, ProductCategory } from "@prisma/client";
import { getBoxQuotaByDate } from "@/lib/quota";
import {
  formatDateDisplay,
  formatPureDate,
  getTodayPureDate,
  getWIBDateParts,
} from "@/lib/time";
import {
  AdminBoxQuotaChart,
  AdminRevenueChart,
  AnimatedRupiah,
  type BoxQuotaDatePoint,
  type DailyRevenuePoint,
  type MonthlyRevenuePoint,
} from "@/components/admin/admin-charts";

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

const ORDER_STATUS_LABEL: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  MENUNGGU_KONFIRMASI: {
    label: "Menunggu Konfirmasi",
    className: "bg-[#F2EBE1] border-[#B8926A]/50 text-[#4E3626]",
  },
  DITOLAK: {
    label: "Ditolak",
    className: "bg-red-50 border-red-200 text-red-800",
  },
  MENUNGGU_PEMBAYARAN: {
    label: "Menunggu Pembayaran",
    className: "bg-[#FAF7F2] border-[#B8926A]/50 text-[#7B5841]",
  },
  MENUNGGU_VERIFIKASI_PEMBAYARAN: {
    label: "Verifikasi Bayar",
    className: "bg-[#F2EBE1] border-[#4E3626]/40 text-[#4E3626]",
  },
  DIPROSES: {
    label: "Diproses",
    className: "bg-[#4E3626] border-[#4E3626] text-white",
  },
  SELESAI: {
    label: "Selesai",
    className: "bg-emerald-50 border-emerald-200 text-emerald-800",
  },
  DIBATALKAN: {
    label: "Dibatalkan",
    className: "bg-stone-100 border-stone-300 text-stone-600",
  },
  KEDALUWARSA: {
    label: "Kedaluwarsa",
    className: "bg-stone-100 border-stone-300 text-stone-500",
  },
};

export default async function AdminDashboardPage() {
  let user: Awaited<ReturnType<typeof requireAdmin>>;
  try {
    user = await requireAdmin();
  } catch {
    redirect("/login");
  }

  const todayWIB = getTodayPureDate();
  const now = new Date();
  const wibParts = getWIBDateParts(now);

  // Siapkan 6 slot bulan terakhir dalam WIB
  const monthSlots: Array<{ key: string; label: string }> = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(wibParts.year, wibParts.month - 1 - i, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const label = new Intl.DateTimeFormat("id-ID", {
      month: "short",
      timeZone: "UTC",
    }).format(d);
    monthSlots.push({ key: `${y}-${m}`, label });
  }

  const sixMonthsStart = new Date(
    Date.UTC(wibParts.year, wibParts.month - 6, 1, 0 - 7, 0, 0, 0)
  );

  // Siapkan seluruh slot tanggal untuk 6 bulan terakhir dalam WIB
  const daySlots: Array<{ key: string; monthKey: string; label: string }> = [];
  for (let i = 5; i >= 0; i--) {
    const monthStart = new Date(
      Date.UTC(wibParts.year, wibParts.month - 1 - i, 1)
    );
    const y = monthStart.getUTCFullYear();
    const mNum = monthStart.getUTCMonth();
    const mStr = String(mNum + 1).padStart(2, "0");
    const monthKey = `${y}-${mStr}`;
    const daysInMonth = new Date(Date.UTC(y, mNum + 1, 0)).getUTCDate();

    for (let day = 1; day <= daysInMonth; day++) {
      const dStr = String(day).padStart(2, "0");
      daySlots.push({
        key: `${monthKey}-${dStr}`,
        monthKey,
        label: String(day),
      });
    }
  }

  // Ambil ringkasan inventaris, antrean pesanan, agregasi pendapatan/ongkir, grafik 6 bulan, & jadwal mendatang
  const [
    boxCount,
    productCount,
    pendingOrderCount,
    recentOrders,
    revenueAggregate,
    paidOrderItems,
    boxTypes,
    monthlyOrderRows,
    monthlyItemRows,
    dailyOrderRows,
    dailyItemRows,
    upcomingEventDates,
  ] = await Promise.all([
    prisma.boxType.count(),
    prisma.product.count(),
    prisma.order.count({
      where: { status: "MENUNGGU_KONFIRMASI" },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        user: { select: { fullName: true } },
        items: {
          include: {
            product: { select: { name: true } },
          },
        },
      },
    }),
    prisma.order.aggregate({
      _sum: { totalAmount: true, shippingCost: true },
      where: { status: { in: ["DIPROSES", "SELESAI"] } },
    }),
    prisma.orderItem.findMany({
      where: { order: { status: { in: ["DIPROSES", "SELESAI"] } } },
      select: {
        subtotal: true,
        product: { select: { category: true } },
      },
    }),
    prisma.boxType.findMany({
      take: 3,
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        totalQuota: true,
      },
    }),
    prisma.$queryRaw<
      Array<{ monthKey: string; ongkir: bigint | number; orderCount: bigint | number }>
    >`
      SELECT
        to_char("createdAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS "monthKey",
        COALESCE(SUM("shippingCost"), 0) AS "ongkir",
        COUNT(*)::int AS "orderCount"
      FROM "Order"
      WHERE "status" IN ('DIPROSES', 'SELESAI')
        AND "createdAt" >= ${sixMonthsStart}
      GROUP BY 1
    `,
    prisma.$queryRaw<
      Array<{
        monthKey: string;
        category: ProductCategory;
        subtotal: bigint | number;
      }>
    >`
      SELECT
        to_char(o."createdAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS "monthKey",
        p."category" AS "category",
        COALESCE(SUM(oi."subtotal"), 0) AS "subtotal"
      FROM "OrderItem" oi
      JOIN "Order" o ON o."id" = oi."orderId"
      JOIN "Product" p ON p."id" = oi."productId"
      WHERE o."status" IN ('DIPROSES', 'SELESAI')
        AND o."createdAt" >= ${sixMonthsStart}
      GROUP BY 1, 2
    `,
    prisma.$queryRaw<
      Array<{ dateKey: string; ongkir: bigint | number; orderCount: bigint | number }>
    >`
      SELECT
        to_char("createdAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS "dateKey",
        COALESCE(SUM("shippingCost"), 0) AS "ongkir",
        COUNT(*)::int AS "orderCount"
      FROM "Order"
      WHERE "status" IN ('DIPROSES', 'SELESAI')
        AND "createdAt" >= ${sixMonthsStart}
      GROUP BY 1
    `,
    prisma.$queryRaw<
      Array<{
        dateKey: string;
        category: ProductCategory;
        subtotal: bigint | number;
      }>
    >`
      SELECT
        to_char(o."createdAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS "dateKey",
        p."category" AS "category",
        COALESCE(SUM(oi."subtotal"), 0) AS "subtotal"
      FROM "OrderItem" oi
      JOIN "Order" o ON o."id" = oi."orderId"
      JOIN "Product" p ON p."id" = oi."productId"
      WHERE o."status" IN ('DIPROSES', 'SELESAI')
        AND o."createdAt" >= ${sixMonthsStart}
      GROUP BY 1, 2
    `,
    prisma.order.findMany({
      where: {
        eventDate: { gte: todayWIB },
        OR: [
          {
            status: {
              in: [
                OrderStatus.MENUNGGU_VERIFIKASI_PEMBAYARAN,
                OrderStatus.DIPROSES,
                OrderStatus.SELESAI,
              ],
            },
          },
          {
            status: OrderStatus.MENUNGGU_PEMBAYARAN,
            paymentDeadline: { gt: now },
          },
        ],
      },
      distinct: ["eventDate"],
      orderBy: { eventDate: "asc" },
      take: 6,
      select: { eventDate: true },
    }),
  ]);

  const totalRevenue = revenueAggregate._sum.totalAmount ?? 0;
  const shippingRevenue = revenueAggregate._sum.shippingCost ?? 0;

  let maharRevenue = 0;
  let seserahanRevenue = 0;
  for (const item of paidOrderItems) {
    if (item.product.category === ProductCategory.MAHAR) {
      maharRevenue += item.subtotal;
    } else {
      seserahanRevenue += item.subtotal;
    }
  }

  const diffAmount =
    totalRevenue - (maharRevenue + seserahanRevenue + shippingRevenue);

  const categoryTotal = maharRevenue + seserahanRevenue;
  const maharPercent =
    categoryTotal > 0 ? Math.round((maharRevenue / categoryTotal) * 100) : 0;
  const seserahanPercent = categoryTotal > 0 ? 100 - maharPercent : 0;

  // Susun data grafik 6 bulan
  const monthlyMap = new Map<string, MonthlyRevenuePoint>();
  for (const slot of monthSlots) {
    monthlyMap.set(slot.key, {
      monthKey: slot.key,
      label: slot.label,
      mahar: 0,
      seserahan: 0,
      ongkir: 0,
      orderCount: 0,
    });
  }
  for (const row of monthlyOrderRows) {
    const entry = monthlyMap.get(row.monthKey);
    if (entry) {
      entry.ongkir = Number(row.ongkir) || 0;
      entry.orderCount = Number(row.orderCount) || 0;
    }
  }
  for (const row of monthlyItemRows) {
    const entry = monthlyMap.get(row.monthKey);
    if (entry) {
      if (row.category === ProductCategory.MAHAR) {
        entry.mahar = Number(row.subtotal) || 0;
      } else {
        entry.seserahan = Number(row.subtotal) || 0;
      }
    }
  }
  const monthlyChartData = Array.from(monthlyMap.values());

  // Susun data grafik harian untuk 6 bulan terakhir
  const dailyMap = new Map<string, DailyRevenuePoint>();
  for (const slot of daySlots) {
    dailyMap.set(slot.key, {
      dateKey: slot.key,
      monthKey: slot.monthKey,
      label: slot.label,
      mahar: 0,
      seserahan: 0,
      ongkir: 0,
      orderCount: 0,
    });
  }
  for (const row of dailyOrderRows) {
    const entry = dailyMap.get(row.dateKey);
    if (entry) {
      entry.ongkir = Number(row.ongkir) || 0;
      entry.orderCount = Number(row.orderCount) || 0;
    }
  }
  for (const row of dailyItemRows) {
    const entry = dailyMap.get(row.dateKey);
    if (entry) {
      if (row.category === ProductCategory.MAHAR) {
        entry.mahar = Number(row.subtotal) || 0;
      } else {
        entry.seserahan = Number(row.subtotal) || 0;
      }
    }
  }
  const dailyChartData = Array.from(dailyMap.values());

  // Ambil kuota boks per tanggal mendatang via quota.ts
  const quotaReports = await Promise.all(
    upcomingEventDates.map((row) => getBoxQuotaByDate(row.eventDate))
  );
  const quotaDatePoints: BoxQuotaDatePoint[] = quotaReports.map((rep) => ({
    dateStr: rep.date,
    label: formatDateDisplay(rep.date, {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }),
    boxes: rep.boxes.map((b) => ({
      name: b.name,
      used: b.usedQuota,
      remaining: b.remainingQuota,
    })),
  }));

  void formatPureDate;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-[#B8926A]/30 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl text-[#4E3626] tracking-wide">
            Dashboard Admin
          </h1>
          <p className="text-sm text-[#7B5841] mt-1 font-sans">
            Selamat datang kembali,{" "}
            <span className="text-[#2B211A] font-medium">{user.name}</span>.
          </p>
        </div>
      </div>

      {/* Metrik Bersih — Gaya Atelier Ledger */}
      <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#B8926A]/35 divide-y sm:divide-y-0 sm:divide-x divide-[#B8926A]/35 bg-[#FAF7F2] rounded-2xl shadow-[var(--shadow-soft)] overflow-hidden">
        <div className="p-6">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] mb-2 font-sans">
            Tipe Boks Seserahan
          </p>
          <p className="font-heading text-4xl text-[#2B211A] tabular-nums">
            {boxCount}
          </p>
          <div className="mt-4">
            <Link
              href="/admin/boks"
              className="text-xs text-[#4E3626] font-medium hover:text-[#2B211A] underline underline-offset-4"
            >
              Atur Total Boks &rarr;
            </Link>
          </div>
        </div>

        <div className="p-6">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] mb-2 font-sans">
            Total Produk Katalog
          </p>
          <p className="font-heading text-4xl text-[#2B211A] tabular-nums">
            {productCount}
          </p>
          <div className="mt-4">
            <Link
              href="/admin/katalog"
              className="text-xs text-[#4E3626] font-medium hover:text-[#2B211A] underline underline-offset-4"
            >
              Buka katalog produk &rarr;
            </Link>
          </div>
        </div>

        <div className="p-6">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] mb-2 font-sans">
            Pesanan Masuk
          </p>
          <p className="font-heading text-4xl text-[#2B211A] tabular-nums">
            {pendingOrderCount}
          </p>
          <div className="mt-4">
            <Link
              href="/admin/pesanan"
              className="text-xs text-[#4E3626] font-medium hover:text-[#2B211A] underline underline-offset-4"
            >
              Tinjau daftar pesanan &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Layout 2 Kolom Asimetris (7:5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Kolom Kiri (7): Antrean Pesanan */}
        <section className="lg:col-span-7 border border-[#B8926A]/35 bg-[#FAF7F2] rounded-2xl shadow-[var(--shadow-soft)] overflow-hidden">
          <div className="px-6 py-5 border-b border-[#B8926A]/30 bg-[#F2EBE1]/55 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#8A6A3F] font-sans">
                Aktivitas Terbaru
              </p>
              <h2 className="font-heading text-2xl text-[#4E3626] mt-0.5">
                Antrean Pesanan
              </h2>
            </div>
            <Link
              href="/admin/pesanan"
              className="text-[11px] uppercase tracking-[0.14em] text-[#4E3626] hover:text-[#2B211A] border-b border-[#4E3626]/40 hover:border-[#4E3626] pb-0.5 font-sans transition-colors"
            >
              Lihat Semua &rarr;
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="font-heading text-xl text-[#4E3626]">
                Belum Ada Antrean Pesanan
              </p>
              <p className="text-xs text-[#7B5841] mt-1 font-sans">
                Pesanan baru dari klien akan tampil di sini secara otomatis.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#B8926A]/25">
              {recentOrders.map((order) => {
                const firstProduct =
                  order.items[0]?.product.name ?? "Pesanan Kustom";
                const extraCount =
                  order.items.length > 1
                    ? ` +${order.items.length - 1} lainnya`
                    : "";
                const statusInfo = ORDER_STATUS_LABEL[order.status];

                return (
                  <div
                    key={order.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F2EBE1]/35 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2.5">
                        <p className="text-sm font-medium text-[#2B211A] font-sans truncate">
                          {order.user.fullName}
                        </p>
                        <span className="text-[10px] uppercase tracking-[0.12em] text-[#8A6A3F] font-sans tabular-nums">
                          {order.orderCode}
                        </span>
                      </div>
                      <p className="text-xs text-[#6E5A4B] font-sans truncate">
                        {firstProduct}
                        {extraCount}
                      </p>
                    </div>

                    <div className="flex items-center sm:flex-col sm:items-end justify-between gap-2 flex-shrink-0">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em] font-sans border rounded-[2px] ${statusInfo.className}`}
                      >
                        {statusInfo.label}
                      </span>
                      <p className="text-[11px] text-[#7B5841] font-sans tabular-nums">
                        Acara: {formatDate(order.eventDate)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Kolom Kanan (5): Penjualan & Stok */}
        <section className="lg:col-span-5 border border-[#B8926A]/35 bg-[#F2EBE1]/45 rounded-2xl shadow-[var(--shadow-soft)] overflow-hidden divide-y divide-[#B8926A]/30">
          {/* Total Pendapatan & Rincian Ongkir */}
          <div className="p-6 space-y-2">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#8A6A3F] font-sans">
              Ringkasan Finansial
            </p>
            <h2 className="font-heading text-2xl text-[#4E3626]">
              Penjualan &amp; Stok
            </h2>
            <div className="pt-3">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
                Total Pendapatan Terverifikasi
              </p>
              <p className="font-heading text-3xl sm:text-4xl text-[#2B211A] tabular-nums mt-1">
                <AnimatedRupiah value={totalRevenue} />
              </p>

              <div className="mt-3 pt-3 border-t border-[#B8926A]/25 space-y-1 text-xs font-sans">
                <div className="flex justify-between text-[#6E5A4B]">
                  <span>Mahar</span>
                  <span className="tabular-nums text-[#2B211A]">
                    {formatRupiah(maharRevenue)}
                  </span>
                </div>
                <div className="flex justify-between text-[#6E5A4B]">
                  <span>Seserahan</span>
                  <span className="tabular-nums text-[#2B211A]">
                    {formatRupiah(seserahanRevenue)}
                  </span>
                </div>
                <div className="flex justify-between text-[#6E5A4B]">
                  <span>Ongkir</span>
                  <span className="tabular-nums text-[#2B211A]">
                    {formatRupiah(shippingRevenue)}
                  </span>
                </div>
                {diffAmount !== 0 && (
                  <div className="flex justify-between text-[#8A6A3F]">
                    <span>Selisih / Penyesuaian</span>
                    <span className="tabular-nums">
                      {formatRupiah(diffAmount)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Proporsi Subtotal Produk */}
          <div className="p-6 space-y-4 bg-[#FAF7F2]/70">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
                Proporsi Subtotal Produk
              </p>
              <span className="text-[11px] text-[#7B5841] font-sans tabular-nums">
                {maharPercent}% / {seserahanPercent}%
              </span>
            </div>

            {/* Progress Bar CSS */}
            <div className="w-full h-2 bg-[#B8926A]/20 rounded-full overflow-hidden flex">
              <div
                style={{ width: `${maharPercent}%` }}
                className="h-full bg-[#4E3626] transition-all duration-500 motion-reduce:transition-none"
                title={`Mahar ${maharPercent}%`}
              />
              <div
                style={{ width: `${seserahanPercent}%` }}
                className="h-full bg-[#B8926A] transition-all duration-500 motion-reduce:transition-none"
                title={`Seserahan ${seserahanPercent}%`}
              />
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1 font-sans">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-[#4E3626] rounded-[1px] inline-block" />
                  <span className="text-[11px] uppercase tracking-[0.14em] text-[#6E5A4B]">
                    Mahar
                  </span>
                </div>
                <p className="text-xs font-medium text-[#2B211A] tabular-nums">
                  {formatRupiah(maharRevenue)}
                </p>
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-[#B8926A] rounded-[1px] inline-block" />
                  <span className="text-[11px] uppercase tracking-[0.14em] text-[#6E5A4B]">
                    Seserahan
                  </span>
                </div>
                <p className="text-xs font-medium text-[#2B211A] tabular-nums">
                  {formatRupiah(seserahanRevenue)}
                </p>
              </div>
            </div>
          </div>

          {/* Stok 3 Tipe BoxType */}
          <div className="p-6 space-y-3 bg-[#FAF7F2]">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
                Kapasitas Tipe Boks
              </p>
              <Link
                href="/admin/boks"
                className="text-[11px] uppercase tracking-[0.12em] text-[#4E3626] hover:text-[#2B211A] underline underline-offset-4 font-sans"
              >
                Kelola
              </Link>
            </div>

            {boxTypes.length === 0 ? (
              <p className="text-xs text-[#7B5841] font-sans py-2">
                Belum ada tipe boks terdaftar.
              </p>
            ) : (
              <div className="divide-y divide-[#B8926A]/25">
                {boxTypes.map((box) => (
                  <div
                    key={box.id}
                    className="py-2.5 flex items-center justify-between text-xs font-sans"
                  >
                    <span className="text-[#2B211A] font-medium">
                      {box.name}
                    </span>
                    <span className="text-[#6E5A4B] tabular-nums">
                      {box.totalQuota} unit/hari
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 2 Grafik Recharts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <AdminRevenueChart data={monthlyChartData} dailyData={dailyChartData} />
        <AdminBoxQuotaChart dates={quotaDatePoints} />
      </div>
    </div>
  );
}
