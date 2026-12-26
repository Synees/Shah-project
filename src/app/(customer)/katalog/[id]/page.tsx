import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProductCategory } from "@prisma/client";
import { DateAvailabilityChecker } from "@/components/customer/date-availability-checker";
import { FadeSection } from "@/components/customer/fade-section";
import Magnet from "@/components/Magnet";
import { getBookingDateBoundsWIB } from "@/lib/availability";

export const dynamic = "force-dynamic";

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

interface KatalogDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function KatalogDetailPage({
  params,
}: KatalogDetailPageProps) {
  const { id } = await params;

  const product = await prisma.product.findFirst({
    where: {
      id,
      isActive: true,
    },
    include: {
      boxType: true,
    },
  });

  if (!product) {
    notFound();
  }

  const isMahar = product.category === ProductCategory.MAHAR;
  const { minDate, maxDate } = getBookingDateBoundsWIB();

  return (
    <div className="max-w-7xl mx-auto px-6 sm:px-10 py-12 sm:py-16 space-y-12">
      {/* Breadcrumb */}
      <div>
        <Link
          href="/katalog"
          className="group inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] hover:text-[#2B211A] font-sans transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-300 group-hover:-translate-x-1" />
          Kembali ke Katalog
        </Link>
      </div>

      {/* Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Foto Produk */}
        <div className="lg:col-span-6 border border-[#B8926A]/35 bg-[#F2EBE1]/50 p-4 sm:p-5 rounded-3xl shadow-[var(--shadow-soft)]">
          <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#FAF7F2] border border-[#B8926A]/25 rounded-t-full">
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              unoptimized={product.imageUrl.startsWith("data:")}
            />
          </div>
        </div>

        {/* Informasi & Cek Kuota */}
        <div className="lg:col-span-6 space-y-8">
          <div className="space-y-3 border-b border-[#B8926A]/30 pb-6">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A6A3F] font-sans">
              {isMahar ? "Mahar Pernikahan" : "Hias Seserahan"}
            </p>
            <h1 className="font-heading text-4xl sm:text-5xl text-[#4E3626] leading-tight">
              {product.name}
            </h1>
            <p className="font-heading text-3xl text-[#2B211A] tabular-nums pt-1">
              {formatRupiah(product.price)}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
              Deskripsi
            </p>
            <p className="text-sm text-[#2B211A] font-sans leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>

          {/* Ketentuan Waktu & Spesifikasi Boks */}
          <FadeSection delayMs={80}>
            <div className="border border-[#B8926A]/35 bg-[#F2EBE1]/45 p-5 rounded-3xl space-y-4">
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#4E3626] font-sans font-medium">
                  Ketentuan Waktu Layanan
                </p>
                <p className="text-xs text-[#6E5A4B] font-sans leading-relaxed">
                  {isMahar
                    ? "Pengerjaan mahar memerlukan waktu minimal 20 hari sebelum tanggal acara."
                    : "Penyerahan barang seserahan ke studio dilakukan paling lambat 15 hari sebelum tanggal acara (H-15)."}
                </p>
              </div>

              {!isMahar && product.boxType && (
                <div className="pt-3 border-t border-[#B8926A]/25 space-y-1">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#4E3626] font-sans font-medium">
                    Spesifikasi Tipe Boks: {product.boxType.name}
                  </p>
                  {product.boxType.description && (
                    <p className="text-xs text-[#6E5A4B] font-sans leading-relaxed">
                      {product.boxType.description}
                    </p>
                  )}
                  <p className="text-xs text-[#7B5841] font-sans tabular-nums">
                    Kapasitas studio: {product.boxType.totalQuota} unit per tanggal acara.
                  </p>
                </div>
              )}
            </div>
          </FadeSection>

          {/* CTA Ajukan Pemesanan */}
          <div>
            <Magnet padding={40} magnetStrength={4}>
              <Link
                href={`/pesan?productId=${product.id}`}
                className="inline-flex items-center justify-center gap-2 w-full sm:w-auto h-12 px-8 bg-[#4E3626] hover:bg-[#2B211A] text-white text-xs uppercase tracking-[0.14em] font-sans rounded-full transition-colors"
              >
                Ajukan Pemesanan
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </Magnet>
          </div>

          {/* Cek Ketersediaan Boks pada Tanggal Acara */}
          <FadeSection delayMs={140} className="pt-6 border-t border-[#B8926A]/30 space-y-4">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
                Cek Ketersediaan Boks
              </p>
              <p className="text-xs text-[#7B5841] font-sans">
                Periksa sisa kuota boks studio pada tanggal acara pilihan Anda.
              </p>
            </div>

            <DateAvailabilityChecker minDate={minDate} maxDate={maxDate} compact />
          </FadeSection>
        </div>
      </div>
    </div>
  );
}
