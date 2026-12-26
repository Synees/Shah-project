import Link from "next/link";
import Image from "next/image";
import { ArrowRight, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProductCategory } from "@prisma/client";
import { DateAvailabilityChecker } from "@/components/customer/date-availability-checker";
import { getBookingDateBoundsWIB } from "@/lib/availability";
import { siteConfig } from "@/lib/site-config";
import { createWhatsAppLink } from "@/lib/whatsapp";
import Magnet from "@/components/Magnet";
import { FadeSection } from "@/components/customer/fade-section";
import { ServiceMarquee } from "@/components/customer/service-marquee";
import { TiltedCardWrapper } from "@/components/customer/tilted-card-wrapper";

export const dynamic = "force-dynamic";

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function CustomerHomePage() {
  const allActiveProducts = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    include: {
      boxType: {
        select: { name: true },
      },
    },
  });

  // Aturan Hero: ambil maksimal 3 produk aktif isFeatured = true
  const heroProducts = allActiveProducts
    .filter((p) => p.isFeatured)
    .slice(0, 3);

  // Jika kurang dari 2, lengkapi sampai minimal 2 dari produk aktif terbaru
  // dengan memprioritaskan kategori yang belum terwakili (MAHAR & SESERAHAN)
  if (heroProducts.length < 2) {
    const heroIdSet = new Set(heroProducts.map((p) => p.id));
    const representedCategories = new Set(heroProducts.map((p) => p.category));
    const remaining = allActiveProducts.filter((p) => !heroIdSet.has(p.id));

    for (const cat of [ProductCategory.MAHAR, ProductCategory.SESERAHAN]) {
      if (heroProducts.length >= 2) break;
      if (!representedCategories.has(cat)) {
        const candidate = remaining.find(
          (p) => p.category === cat && !heroIdSet.has(p.id)
        );
        if (candidate) {
          heroProducts.push(candidate);
          heroIdSet.add(candidate.id);
          representedCategories.add(cat);
        }
      }
    }

    for (const candidate of remaining) {
      if (heroProducts.length >= 2) break;
      if (!heroIdSet.has(candidate.id)) {
        heroProducts.push(candidate);
        heroIdSet.add(candidate.id);
      }
    }
  }

  // Koleksi Pilihan: selalu tampilkan 4 produk aktif terbaru (tanpa menyembunyikan produk hero)
  const collectionProducts = allActiveProducts.slice(0, 4);

  const { minDate, maxDate } = getBookingDateBoundsWIB();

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

  const collectionGridClass =
    "grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-6 justify-items-start";

  const mainHero = heroProducts[0] ?? null;
  const secondaryHero = heroProducts[1] ?? null;
  const tertiaryHero = heroProducts[2] ?? null;

  const getCategoryLabel = (cat: ProductCategory) =>
    cat === ProductCategory.MAHAR ? "Mahar" : "Hias Seserahan";

  return (
    <div className="overflow-x-clip">
      {/* 1. Hero Asimetris Komposisi Arch (#FAF7F2) */}
      <section className="bg-[#FAF7F2] pt-12 pb-24 md:pt-20 md:pb-32">
        <div className="max-w-7xl mx-auto px-6 sm:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Kolom Kiri: Teks (tampil lebih dulu di mobile) */}
            <div className="lg:col-span-6 space-y-7">
              <h1 className="font-heading font-normal text-[clamp(2.4rem,4.6vw,4.15rem)] text-[#4E3626] leading-[1.12] tracking-wide">
                Mahar dan seserahan pernikahan, dirangkai{" "}
                <span className="font-script text-[1.18em] text-[#8A6A3F] leading-none inline-block px-0.5">
                  khusus
                </span>{" "}
                untuk Anda.
              </h1>
              <p className="hero-enter-1 text-base text-[#6E5A4B] font-sans max-w-xl leading-relaxed">
                Shah Project membuat mahar pernikahan dan menyewakan serta menata boks seserahan untuk hari istimewa Anda.
              </p>

              <div className="hero-enter-2 flex flex-wrap items-center gap-3.5 pt-2">
                <Magnet padding={40} magnetStrength={4}>
                  <Link
                    href="/katalog?kategori=MAHAR"
                    className="inline-flex items-center justify-center gap-2 h-12 px-7 bg-[#4E3626] hover:bg-[#2B211A] text-white text-xs uppercase tracking-[0.14em] font-sans rounded-full transition-colors"
                  >
                    Lihat Mahar
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </Magnet>
                <Magnet padding={40} magnetStrength={4}>
                  <Link
                    href="/katalog?kategori=SESERAHAN"
                    className="inline-flex items-center justify-center h-12 px-7 border border-[#B8926A]/65 hover:border-[#4E3626] text-[#4E3626] hover:text-[#2B211A] text-xs uppercase tracking-[0.14em] font-sans rounded-full transition-colors"
                  >
                    Lihat Seserahan
                  </Link>
                </Magnet>
              </div>

              <div className="hero-enter-3 pt-1">
                <Link
                  href="#cek-jadwal"
                  className="relative inline-block text-xs uppercase tracking-[0.16em] text-[#8A6A3F] hover:text-[#4E3626] pb-1 font-sans transition-colors after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-px after:w-full after:bg-[#4E3626]/60 after:origin-left after:scale-x-50 hover:after:scale-x-100 after:transition-transform after:duration-300"
                >
                  Cek jadwal boks &rarr;
                </Link>
              </div>
            </div>

            {/* Kolom Kanan: Komposisi Arch (Mobile & Tablet/Desktop <1280px: 2 arch terlihat penuh; >=1280px: opsional arch ke-3) */}
            <div className="lg:col-span-6">
              {mainHero ? (
                <div className="grid grid-cols-2 xl:grid-cols-12 gap-4 sm:gap-5 items-end pb-4">
                  {/* Arch Utama — langsung terlihat sejak render pertama (tanpa opacity: 0) */}
                  <Link
                    href={`/katalog/${mainHero.id}`}
                    className={`group block ${
                      tertiaryHero ? "xl:col-span-5" : "xl:col-span-7"
                    }`}
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F2EBE1] border border-[#B8926A]/35 rounded-t-full shadow-[var(--shadow-soft)]">
                      <Image
                        src={mainHero.imageUrl}
                        alt={mainHero.name}
                        fill
                        priority
                        sizes="(max-width: 768px) 46vw, (max-width: 1280px) 24vw, 20vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        unoptimized={mainHero.imageUrl.startsWith("data:")}
                      />
                    </div>
                    <div className="mt-3 flex justify-center">
                      <span className="font-script text-xl sm:text-2xl text-[#4E3626] bg-[#FAF7F2]/95 border border-[#B8926A]/35 px-3.5 py-1 rounded-full leading-none whitespace-nowrap">
                        {getCategoryLabel(mainHero.category)}
                      </span>
                    </div>
                  </Link>

                  {/* Arch ke-2 */}
                  {secondaryHero && (
                    <Link
                      href={`/katalog/${secondaryHero.id}`}
                      className={`hero-enter-1 group block pb-2 sm:pb-6 ${
                        tertiaryHero ? "xl:col-span-4" : "xl:col-span-5"
                      }`}
                    >
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F2EBE1] border border-[#B8926A]/35 rounded-t-full shadow-[var(--shadow-soft)]">
                        <Image
                          src={secondaryHero.imageUrl}
                          alt={secondaryHero.name}
                          fill
                          loading="lazy"
                          sizes="(max-width: 768px) 46vw, (max-width: 1280px) 24vw, 17vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          unoptimized={secondaryHero.imageUrl.startsWith("data:")}
                        />
                      </div>
                      <div className="mt-3 flex justify-center">
                        <span className="font-script text-lg sm:text-xl text-[#8A6A3F] bg-[#FAF7F2]/95 border border-[#B8926A]/35 px-3 py-1 rounded-full leading-none whitespace-nowrap">
                          {getCategoryLabel(secondaryHero.category)}
                        </span>
                      </div>
                    </Link>
                  )}

                  {/* Arch ke-3 (hanya di layar >= 1280px, tidak menimpa atau terpotong) */}
                  {tertiaryHero && (
                    <Link
                      href={`/katalog/${tertiaryHero.id}`}
                      className="hero-enter-2 group hidden xl:block xl:col-span-3 pb-10"
                    >
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F2EBE1] border border-[#B8926A]/35 rounded-t-full shadow-[var(--shadow-soft)]">
                        <Image
                          src={tertiaryHero.imageUrl}
                          alt={tertiaryHero.name}
                          fill
                          loading="lazy"
                          sizes="13vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          unoptimized={tertiaryHero.imageUrl.startsWith("data:")}
                        />
                      </div>
                      <div className="mt-3 flex justify-center">
                        <span className="font-script text-lg text-[#8A6A3F] bg-[#FAF7F2]/95 border border-[#B8926A]/35 px-3 py-1 rounded-full leading-none whitespace-nowrap">
                          {getCategoryLabel(tertiaryHero.category)}
                        </span>
                      </div>
                    </Link>
                  )}
                </div>
              ) : (
                <div className="border border-[#B8926A]/40 bg-[#F2EBE1]/55 p-10 sm:p-12 rounded-3xl rounded-t-full shadow-[var(--shadow-soft)] aspect-[3/4] max-w-sm mx-auto flex flex-col justify-between text-center items-center">
                  <span className="text-[11px] uppercase tracking-[0.18em] text-[#8A6A3F] font-sans mt-8">
                    Atelier Shah Project
                  </span>
                  <p className="font-heading font-normal text-3xl text-[#4E3626] leading-snug">
                    Setiap rangkaian disusun dengan ketelitian tangan dan pemilihan material yang selaras.
                  </p>
                  <div className="h-px bg-[#B8926A]/40 w-16 mb-4" aria-hidden="true" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Cek Ketersediaan Boks (#cek-jadwal) — Latar #F2EBE1 */}
      <section
        id="cek-jadwal"
        className="bg-[#F2EBE1] border-t border-[#B8926A]/30 rounded-t-[2.5rem] md:rounded-t-[4rem] -mt-8 md:-mt-12 relative z-10 pt-16 pb-24 md:pt-20 md:pb-28"
      >
        <FadeSection className="max-w-7xl mx-auto px-6 sm:px-10 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-heading font-normal text-[clamp(1.85rem,3.5vw,2.75rem)] leading-[1.1] text-[#4E3626]">
              Periksa Kuota Boks Seserahan
            </h2>
            <p className="text-sm text-[#6E5A4B] font-sans leading-relaxed">
              Pilih tanggal acara pernikahan Anda untuk melihat sisa unit masing-masing tipe boks yang tersedia pada tanggal tersebut.
            </p>
          </div>

          <DateAvailabilityChecker minDate={minDate} maxDate={maxDate} />

          <div className="pt-4">
            <ServiceMarquee />
          </div>
        </FadeSection>
      </section>

      {/* 3. Koleksi Pilihan (#koleksi) — Latar #FAF7F2 */}
      <section
        id="koleksi"
        className="bg-[#FAF7F2] border-t border-[#B8926A]/30 rounded-t-[2.5rem] md:rounded-t-[4rem] -mt-8 md:-mt-12 relative z-10 pt-16 pb-24 md:pt-20 md:pb-28"
      >
        <FadeSection className="max-w-7xl mx-auto px-6 sm:px-10 space-y-10">
          {collectionProducts.length === 0 ? (
            <div className="border border-[#B8926A]/35 bg-[#F2EBE1]/45 p-8 sm:p-10 rounded-3xl shadow-[var(--shadow-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A6A3F] font-sans">
                  Katalog Studio
                </p>
                <p className="font-heading font-normal text-2xl sm:text-3xl text-[#4E3626]">
                  Telusuri seluruh pilihan mahar dan seserahan kami.
                </p>
              </div>
              <Link
                href="/katalog"
                className="inline-flex items-center justify-center gap-2 h-11 px-7 bg-[#4E3626] hover:bg-[#2B211A] text-white text-xs uppercase tracking-[0.14em] font-sans rounded-full transition-colors flex-shrink-0"
              >
                Lihat seluruh koleksi
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#B8926A]/30 pb-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A6A3F] font-sans">
                    Pilihan Terbaru
                  </p>
                  <h2 className="font-heading font-normal text-[clamp(1.85rem,3.5vw,2.75rem)] leading-[1.1] text-[#4E3626] mt-1">
                    Koleksi Pilihan
                  </h2>
                </div>

                <Link
                  href="/katalog"
                  className="relative inline-block text-[11px] uppercase tracking-[0.16em] text-[#4E3626] hover:text-[#2B211A] pb-1 font-sans self-start sm:self-auto after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-px after:w-full after:bg-[#4E3626]/70 after:origin-left after:scale-x-50 hover:after:scale-x-100 after:transition-transform after:duration-300"
                >
                  Lihat seluruh koleksi &rarr;
                </Link>
              </div>

              {collectionProducts.length === 1 ? (
                (() => {
                  const single = collectionProducts[0];
                  return (
                    <Link
                      href={`/katalog/${single.id}`}
                      className="group grid grid-cols-1 md:grid-cols-12 gap-8 items-center border border-[#B8926A]/35 bg-[#FAF7F2] hover:border-[#4E3626]/60 rounded-3xl shadow-[var(--shadow-soft)] p-4 sm:p-6 transition-colors"
                    >
                      <div className="md:col-span-5">
                        <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F2EBE1] border border-[#B8926A]/25 rounded-t-full">
                          <Image
                            src={single.imageUrl}
                            alt={single.name}
                            fill
                            sizes="(max-width: 768px) 100vw, 40vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            unoptimized={single.imageUrl.startsWith("data:")}
                          />
                        </div>
                      </div>
                      <div className="md:col-span-7 space-y-4 px-2">
                        <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-[#8A6A3F] font-sans">
                          <span>{single.category}</span>
                          {single.boxType && (
                            <span className="text-[#7B5841]">
                              &bull; {single.boxType.name}
                            </span>
                          )}
                        </div>
                        <h3 className="font-heading font-normal text-3xl sm:text-4xl text-[#4E3626] leading-snug">
                          {single.name}
                        </h3>
                        <p className="text-sm text-[#6E5A4B] font-sans line-clamp-3 leading-relaxed">
                          {single.description}
                        </p>
                        <div className="pt-2 flex items-center justify-between border-t border-[#B8926A]/25">
                          <p className="text-base font-medium text-[#2B211A] font-sans tabular-nums">
                            {formatRupiah(single.price)}
                          </p>
                          <span className="text-[11px] uppercase tracking-[0.14em] text-[#4E3626] font-sans">
                            Lihat Detail &rarr;
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })()
              ) : (
                <div className={collectionGridClass}>
                  {collectionProducts.map((product, idx) => (
                    <FadeSection key={product.id} delayMs={idx * 80} className="w-full max-w-[340px]">
                      <TiltedCardWrapper className="w-full">
                        <Link
                          href={`/katalog/${product.id}`}
                          className="group w-full border border-[#B8926A]/35 bg-[#FAF7F2] hover:border-[#4E3626]/60 rounded-3xl shadow-[var(--shadow-soft)] p-3 transition-colors flex flex-col"
                        >
                          <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F2EBE1] border border-[#B8926A]/25 rounded-t-full">
                            <Image
                              src={product.imageUrl}
                              alt={product.name}
                              fill
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                              unoptimized={product.imageUrl.startsWith("data:")}
                            />
                          </div>
                          <div className="pt-4 px-2 pb-2 flex-1 flex flex-col justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.14em] text-[#8A6A3F] font-sans">
                                <span>{product.category}</span>
                                {product.boxType && (
                                  <span className="truncate text-[#7B5841]">
                                    {product.boxType.name}
                                  </span>
                                )}
                              </div>
                              <h3 className="font-heading font-normal text-xl text-[#2B211A] leading-snug">
                                {product.name}
                              </h3>
                            </div>

                            <p className="text-xs font-medium text-[#4E3626] font-sans tabular-nums">
                              {formatRupiah(product.price)}
                            </p>
                          </div>
                        </Link>
                      </TiltedCardWrapper>
                    </FadeSection>
                  ))}
                </div>
              )}
            </>
          )}
        </FadeSection>
      </section>

      {/* 4. Profil Studio, Ketentuan Layanan & Alur Pemesanan (#tentang, #layanan) — Latar #F2EBE1 */}
      <section
        id="tentang"
        className="bg-[#F2EBE1] border-t border-[#B8926A]/30 rounded-t-[2.5rem] md:rounded-t-[4rem] -mt-8 md:-mt-12 relative z-10 pt-16 pb-24 md:pt-20 md:pb-28"
      >
        <FadeSection className="max-w-7xl mx-auto px-6 sm:px-10 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A6A3F] font-sans">
                Tentang Kami
              </p>
              <h2 className="font-heading font-normal text-[clamp(1.85rem,3.5vw,2.75rem)] leading-[1.1] text-[#4E3626]">
                Dirangkai dengan Ketelitian &amp; Keselarasan
              </h2>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <p className="text-sm sm:text-base text-[#2B211A] font-sans leading-relaxed">
                Shah Project melayani pembuatan mahar pernikahan dan penyewaan sekaligus penataan boks seserahan.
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
                    Pesanan mahar membutuhkan waktu pengerjaan sekitar 20 hari, jadi ajukan paling lambat 20 hari sebelum tanggal acara.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#4E3626] font-sans font-medium">
                    Penyerahan Seserahan
                  </p>
                  <p className="text-xs text-[#6E5A4B] font-sans leading-relaxed">
                    Barang seserahan diserahkan ke studio paling lambat 15 hari sebelum tanggal acara (H-15). Kuota boks dihitung per tanggal acara.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Alur Pemesanan 01-04 (4 kartu terpisah + garis penghubung desktop) */}
          <div className="pt-10 border-t border-[#B8926A]/35 space-y-8">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A6A3F] font-sans">
                Alur Pemesanan
              </p>
              <h3 className="font-heading font-normal text-[clamp(1.65rem,3vw,2.25rem)] leading-[1.1] text-[#4E3626] mt-1">
                Empat Tahap Menuju Hari Acara
              </h3>
            </div>

            <div className="relative">
              <div
                className="hidden lg:block absolute top-11 left-12 right-12 h-px bg-[#B8926A]/45 z-0"
                aria-hidden="true"
              />
              <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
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
                    desc: "Setelah pengajuan disetujui studio, lakukan pembayaran penuh dalam 24 jam.",
                  },
                  {
                    step: "04",
                    title: "Perangkaian & Serah Terima",
                    desc: "Tim kami merangkai pesanan Anda hingga siap diambil atau dikirim sesuai jadwal.",
                  },
                ].map((item, idx) => (
                  <FadeSection key={item.step} delayMs={idx * 80}>
                    <div className="border border-[#B8926A]/35 bg-[#FAF7F2] p-6 rounded-3xl shadow-[var(--shadow-soft)] space-y-2.5 h-full">
                      <p className="font-heading font-normal text-2xl text-[#8A6A3F] tabular-nums">
                        {item.step}
                      </p>
                      <p className="text-sm font-medium text-[#2B211A] font-sans">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#6E5A4B] font-sans leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </FadeSection>
                ))}
              </div>
            </div>
          </div>
        </FadeSection>
      </section>

      {/* 5. Kontak Studio (#kontak) — Latar #FAF7F2 */}
      <section
        id="kontak"
        className="bg-[#FAF7F2] border-t border-[#B8926A]/30 rounded-t-[2.5rem] md:rounded-t-[4rem] -mt-8 md:-mt-12 relative z-10 pt-16 pb-24 md:pt-20 md:pb-28"
      >
        <FadeSection className="max-w-7xl mx-auto px-6 sm:px-10">
          <div className="border border-[#B8926A]/35 bg-[#FAF7F2] p-8 sm:p-12 rounded-3xl shadow-[var(--shadow-soft)] flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-2 max-w-lg">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A6A3F] font-sans">
                Konsultasi Studio
              </p>
              <h2 className="font-heading font-normal text-[clamp(1.85rem,3.5vw,2.5rem)] leading-[1.1] text-[#4E3626]">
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
                  <MapPin className="w-4 h-4 text-[#8A6A3F] flex-shrink-0" aria-hidden="true" />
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
                <Magnet padding={40} magnetStrength={4}>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2.5 h-11 px-6 bg-[#4E3626] hover:bg-[#2B211A] text-white text-xs uppercase tracking-[0.14em] font-sans rounded-full transition-colors"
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
                </Magnet>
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
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 border border-[#B8926A]/50 hover:border-[#4E3626] text-[#4E3626] hover:text-[#2B211A] text-xs uppercase tracking-[0.14em] font-sans rounded-full transition-colors"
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
        </FadeSection>
      </section>
    </div>
  );
}
