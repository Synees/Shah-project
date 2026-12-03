import { requireAdmin } from "@/lib/auth-guards";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function AdminDashboardPage() {
  let user: Awaited<ReturnType<typeof requireAdmin>>;
  try {
    user = await requireAdmin();
  } catch {
    redirect("/login");
  }

  // Ambil ringkasan inventaris & pesanan dari database
  const [boxCount, productCount, pendingOrderCount] = await Promise.all([
    prisma.boxType.count(),
    prisma.product.count(),
    prisma.order.count({
      where: { status: "MENUNGGU_KONFIRMASI" },
    }),
  ]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-[#B8926A]/30 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl text-[#4E3626] tracking-wide">
            Dashboard Admin
          </h1>
          <p className="text-sm text-[#7B5841] mt-1 font-sans">
            Selamat datang kembali, <span className="text-[#2B211A] font-medium">{user.name}</span>.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/katalog"
            className="inline-flex items-center justify-center h-10 px-4 bg-[#4E3626] hover:bg-[#2B211A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-[2px] transition-colors"
          >
            + Kelola Katalog
          </Link>
          <Link
            href="/admin/boks"
            className="inline-flex items-center justify-center h-10 px-4 border border-[#B8926A]/45 hover:border-[#4E3626] text-[#4E3626] text-[11px] uppercase tracking-[0.14em] font-sans rounded-[2px] transition-colors"
          >
            Atur Kuota Boks
          </Link>
        </div>
      </div>

      {/* Metrik Bersih — Gaya Atelier Ledger (tanpa shadow, border tipis, tabular-nums) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#B8926A]/35 divide-y sm:divide-y-0 sm:divide-x divide-[#B8926A]/35 bg-[#FAF7F2] rounded-[2px]">
        <div className="p-6">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] mb-2 font-sans">
            Tipe Boks Seserahan
          </p>
          <p className="font-heading text-4xl text-[#2B211A] tabular-nums">
            {boxCount}
          </p>
          <p className="text-xs text-[#7B5841] mt-2 font-sans">
            Varian boks fisik yang terdaftar di studio.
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
          <p className="text-xs text-[#7B5841] mt-2 font-sans">
            Koleksi mahar dan rangkaian hias seserahan.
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
          <p className="text-xs text-[#7B5841] mt-2 font-sans">
            Menunggu konfirmasi dan persetujuan kuota.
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

      {/* Pedoman Operasional Studio */}
      <div className="border border-[#B8926A]/30 bg-[#F2EBE1]/45 p-6 sm:p-8 rounded-[2px] space-y-4">
        <h2 className="font-heading text-2xl text-[#4E3626]">
          Pedoman Pengelolaan Operasional
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#2B211A] font-sans">
              1. Kategori Mahar
            </p>
            <p className="text-xs text-[#6E5A4B] leading-relaxed font-sans">
              Produk mahar merupakan karya pesanan murni tanpa sewa boks fisik, sehingga tidak memotong alokasi kuota boks pada tanggal acara.
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#2B211A] font-sans">
              2. Kategori Seserahan
            </p>
            <p className="text-xs text-[#6E5A4B] leading-relaxed font-sans">
              Setiap produk seserahan wajib ditautkan ke salah satu tipe boks. Total boks akan otomatis terpotong saat pesanan disetujui owner.
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#2B211A] font-sans">
              3. Standar Media Studio
            </p>
            <p className="text-xs text-[#6E5A4B] leading-relaxed font-sans">
              Foto karya otomatis dikompresi ke format WebP (maks. 0.25 MB) di browser sebelum diunggah ke Vercel Blob untuk menjamin performa website tetap ringan.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
