import Link from "next/link";
import Image from "next/image";
import { ArrowRight, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProductCategory } from "@prisma/client";
import { DateAvailabilityChecker } from "@/components/customer/date-availability-checker";
import { siteConfig } from "@/lib/site-config";
import { createWhatsAppLink } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function CustomerHomePage() {
  const featuredProducts = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    take: 4,
    include: {
      boxType: {
        select: { name: true },
      },
    },
  });

  const heroProduct = featuredProducts[0] ?? null;

  const hasWhatsapp = Boolean(siteConfig.whatsappNumber);
  const hasAddress = Boolean(siteConfig.studioAddress);
  const hasInstagram = Boolean(siteConfig.instagramHandle);

  const whatsappHref = hasWhatsapp
    ? createWhatsAppLink(
        siteConfig.whatsappNumber,
        "Halo Shah Project, saya ingin berkonsultasi mengenai pemesanan mahar atau seserahan."
      )
    : null;
  const instagramClean = siteConfig.instagramHandle.replace(/^@/, "");

  return (
    <div className="divide-y divide-[#B8926A]/30">
      {/* 1. Hero Asimetris */}
      <section className="max-w-7xl mx-auto px-6 sm:px-10 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-7 space-y-7">
            <p className="font-script text-3xl text-[#B8926A]">
              Perangkaian Mahar &amp; Seserahan
            </p>
            <h1 className="font-heading text-5xl sm:text-6xl xl:text-7xl text-[#4E3626] leading-[1.05] tracking-wide">
              Detail yang Dirangkai Khusus untuk Hari Istimewa Anda.
            </h1>
            <p className="text-base text-[#6E5A4B] font-sans max-w-xl leading-relaxed">
              Shah Project menghadirkan mahar pernikahan kustom dan penataan boks seserahan dengan sentuhan editorial yang hangat dan terkurasi.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/katalog"
                className="inline-flex items-center justify-center gap-2 h-12 px-7 bg-[#4E3626] hover:bg-[#2B211A] text-white text-xs uppercase tracking-[0.14em] font-sans rounded-[2px] transition-colors"
              >
                Jelajahi Katalog
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="#cek-jadwal"
                className="inline-flex items-center justify-center h-12 px-7 border border-[#B8926A]/55 hover:border-[#4E3626] text-[#4E3626] hover:text-[#2B211A] text-xs uppercase tracking-[0.14em] font-sans rounded-[2px] transition-colors"
              >
                Cek Jadwal Boks
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            {heroProduct ? (
              <Link
                href={`/katalog/${heroProduct.id}`}
                className="block border border-[#B8926A]/40 bg-[#F2EBE1]/50 p-4 rounded-[2px] group"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#FAF7F2] border border-[#B8926A]/25 rounded-[2px]">
                  <Image
                    src={heroProduct.imageUrl}
                    alt={heroProduct.name}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    unoptimized={heroProduct.imageUrl.startsWith("data:")}
                  />
                </div>
                <div className="pt-4 flex items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#B8926A] font-sans">
                      {heroProduct.category === ProductCategory.MAHAR
                        ? "Mahar Pernikahan"
                        : "Hias Seserahan"}
                    </p>
                    <p className="font-heading text-2xl text-[#4E3626] truncate mt-0.5">
                      {heroProduct.name}
                    </p>
                  </div>
                  <p className="text-xs font-medium text-[#2B211A] font-sans tabular-nums flex-shrink-0">
                    {formatRupiah(heroProduct.price)}
                  </p>
                </div>
              </Link>
            ) : (
              <div className="border border-[#B8926A]/40 bg-[#F2EBE1]/55 p-10 sm:p-12 rounded-[2px] aspect-[4/5] flex flex-col justify-between">
                <span className="text-[11px] uppercase tracking-[0.18em] text-[#B8926A] font-sans">
                  Atelier Shah Project
                </span>
                <p className="font-heading text-3xl text-[#4E3626] leading-snug">
                  Setiap rangkaian disusun dengan ketelitian tangan dan pemilihan material yang selaras.
                </p>
                <div className="h-px bg-[#B8926A]/40 w-16" aria-hidden="true" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Cek Ketersediaan Boks (#cek-jadwal) */}
      <section id="cek-jadwal" className="bg-[#F2EBE1]/45">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 py-16 sm:py-20 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#B8926A] font-sans">
              Ketersediaan Studio
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl text-[#4E3626]">
              Periksa Kuota Boks Seserahan
            </h2>
            <p className="text-sm text-[#6E5A4B] font-sans leading-relaxed">
              Pilih tanggal acara pernikahan Anda untuk melihat sisa unit masing-masing tipe boks yang tersedia pada tanggal tersebut.
            </p>
          </div>

          <DateAvailabilityChecker />
        </div>
      </section>

      {/* 3. Koleksi Pilihan (#koleksi) */}
      <section id="koleksi" className="max-w-7xl mx-auto px-6 sm:px-10 py-16 sm:py-24 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#B8926A]/30 pb-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#B8926A] font-sans">
              Kurasi Terbaru
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl text-[#4E3626] mt-1">
              Koleksi Pilihan
            </h2>
          </div>

          <Link
            href="/katalog"
            className="text-[11px] uppercase tracking-[0.16em] text-[#4E3626] hover:text-[#2B211A] border-b border-[#4E3626]/40 hover:border-[#4E3626] pb-0.5 font-sans self-start sm:self-auto"
          >
            Lihat Seluruh Katalog &rarr;
          </Link>
        </div>

        {featuredProducts.length === 0 ? (
          <div className="border border-[#B8926A]/35 bg-[#F2EBE1]/40 p-12 text-center rounded-[2px] space-y-2">
            <p className="font-heading text-2xl text-[#4E3626]">
              Katalog Sedang Disiapkan
            </p>
            <p className="text-sm text-[#6E5A4B] font-sans max-w-md mx-auto">
              Koleksi mahar dan boks seserahan terbaru akan segera hadir di halaman ini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <Link
                key={product.id}
                href={`/katalog/${product.id}`}
                className="group border border-[#B8926A]/35 bg-[#FAF7F2] hover:border-[#4E3626]/60 rounded-[2px] transition-colors flex flex-col"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F2EBE1] border-b border-[#B8926A]/25">
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    unoptimized={product.imageUrl.startsWith("data:")}
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.14em] text-[#B8926A] font-sans">
                      <span>{product.category}</span>
                      {product.boxType && (
                        <span className="truncate text-[#7B5841]">
                          {product.boxType.name}
                        </span>
                      )}
                    </div>
                    <h3 className="font-heading text-xl text-[#2B211A] leading-snug">
                      {product.name}
                    </h3>
                  </div>

                  <p className="text-xs font-medium text-[#4E3626] font-sans tabular-nums">
                    {formatRupiah(product.price)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 4. Profil Studio, Ketentuan Layanan & Alur Pemesanan (#tentang, #layanan) */}
      <section id="tentang" className="bg-[#F2EBE1]/45">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 py-16 sm:py-24 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#B8926A] font-sans">
                Tentang Studio
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl text-[#4E3626] leading-tight">
                Dirangkai dengan Ketelitian &amp; Keselarasan
              </h2>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <p className="text-sm sm:text-base text-[#2B211A] font-sans leading-relaxed">
                Shah Project melayani pembuatan mahar pernikahan dan penyewaan sekaligus penataan boks seserahan. Setiap pesanan dikerjakan satu per satu menyesuaikan palet warna dan karakter acara Anda.
              </p>

              <div
                id="layanan"
                className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#B8926A]/35"
              >
                <div className="space-y-1.5">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#4E3626] font-sans font-medium">
                    Pengerjaan Mahar
                  </p>
                  <p className="text-xs text-[#6E5A4B] font-sans leading-relaxed">
                    Memerlukan waktu pengerjaan minimal 20 hari sebelum tanggal acara agar detail komposisi dan pengeringan terselesaikan dengan rapi.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#4E3626] font-sans font-medium">
                    Penyerahan Seserahan
                  </p>
                  <p className="text-xs text-[#6E5A4B] font-sans leading-relaxed">
                    Barang seserahan diserahkan ke studio paling lambat 15 hari sebelum tanggal acara (H-15), dan kuota boks terkunci per tanggal acara.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Alur Pemesanan 01-04 */}
          <div className="pt-10 border-t border-[#B8926A]/35 space-y-8">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#B8926A] font-sans">
                Alur Pemesanan
              </p>
              <h3 className="font-heading text-2xl sm:text-3xl text-[#4E3626] mt-1">
                Empat Tahap Menuju Hari Acara
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#B8926A]/35 divide-y sm:divide-y-0 sm:divide-x divide-[#B8926A]/35 bg-[#FAF7F2] rounded-[2px]">
              {[
                {
                  step: "01",
                  title: "Pilih Koleksi",
                  desc: "Telusuri katalog mahar atau boks seserahan yang sesuai dengan konsep acara Anda.",
                },
                {
                  step: "02",
                  title: "Periksa Tanggal",
                  desc: "Pastikan kuota boks tersedia pada tanggal acara dan memenuhi batas waktu pengerjaan.",
                },
                {
                  step: "03",
                  title: "Konfirmasi & Bayar",
                  desc: "Setelah pengajuan disetujui studio, selesaikan pembayaran dalam batas waktu yang ditentukan.",
                },
                {
                  step: "04",
                  title: "Perangkaian & Serah Terima",
                  desc: "Tim kami merangkai pesanan Anda hingga siap diambil atau dikirim sesuai jadwal.",
                },
              ].map((item) => (
                <div key={item.step} className="p-6 space-y-2.5">
                  <p className="font-heading text-2xl text-[#B8926A] tabular-nums">
                    {item.step}
                  </p>
                  <p className="text-sm font-medium text-[#2B211A] font-sans">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#6E5A4B] font-sans leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Kontak Studio (#kontak) */}
      <section id="kontak" className="max-w-7xl mx-auto px-6 sm:px-10 py-16 sm:py-20">
        <div className="border border-[#B8926A]/35 bg-[#FAF7F2] p-8 sm:p-12 rounded-[2px] flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-2 max-w-lg">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#B8926A] font-sans">
              Konsultasi Studio
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl text-[#4E3626]">
              Diskusikan Kebutuhan Acara Anda
            </h2>
            {hasAddress ? (
              <a
                href={
                  siteConfig.studioMapsUrl ||
                  `https://maps.google.com/?q=${encodeURIComponent(siteConfig.studioAddress)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-[#6E5A4B] hover:text-[#2B211A] font-sans pt-1 transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#B8926A] flex-shrink-0" />
                <span className="underline underline-offset-4 decoration-[#B8926A]/45">
                  {siteConfig.studioAddress}
                </span>
              </a>
            ) : (
              <p className="text-sm text-[#7B5841] font-sans">
                Alamat studio segera tersedia.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 h-11 px-6 bg-[#4E3626] hover:bg-[#2B211A] text-white text-xs uppercase tracking-[0.14em] font-sans rounded-[2px] transition-colors"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                  aria-hidden="true"
                >
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
                <span>WhatsApp</span>
              </a>
            ) : (
              <span className="text-xs text-[#7B5841] font-sans">
                Kontak studio segera tersedia
              </span>
            )}

            {hasInstagram && (
              <a
                href={`https://instagram.com/${instagramClean}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 border border-[#B8926A]/50 hover:border-[#4E3626] text-[#4E3626] hover:text-[#2B211A] text-xs uppercase tracking-[0.14em] font-sans rounded-[2px] transition-colors"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <span>@{instagramClean}</span>
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
