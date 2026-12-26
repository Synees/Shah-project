import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { ProductCategory } from "@prisma/client";
import { FadeSection } from "@/components/customer/fade-section";
import { TiltedCardWrapper } from "@/components/customer/tilted-card-wrapper";

export const dynamic = "force-dynamic";

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

interface KatalogPageProps {
  searchParams: Promise<{
    kategori?: string;
    boks?: string;
  }>;
}

export default async function KatalogPage({ searchParams }: KatalogPageProps) {
  const params = await searchParams;
  const kategoriRaw = (params.kategori ?? "SEMUA").toUpperCase();
  const selectedCategory: "SEMUA" | ProductCategory =
    kategoriRaw === ProductCategory.MAHAR
      ? ProductCategory.MAHAR
      : kategoriRaw === ProductCategory.SESERAHAN
      ? ProductCategory.SESERAHAN
      : "SEMUA";

  const selectedBoxId = params.boks?.trim() || "";

  const [products, boxTypes] = await Promise.all([
    prisma.product.findMany({
      where: {
        isActive: true,
        ...(selectedCategory !== "SEMUA" ? { category: selectedCategory } : {}),
        ...(selectedBoxId && selectedCategory !== ProductCategory.MAHAR
          ? { boxTypeId: selectedBoxId }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        boxType: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),
    prisma.boxType.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
      },
    }),
  ]);

  function buildFilterUrl(nextCategory: string, nextBox: string) {
    const query = new URLSearchParams();
    if (nextCategory !== "SEMUA") query.set("kategori", nextCategory);
    if (nextBox && nextCategory !== ProductCategory.MAHAR) {
      query.set("boks", nextBox);
    }
    const qs = query.toString();
    return qs ? `/katalog?${qs}` : "/katalog";
  }

  return (
    <div className="max-w-7xl mx-auto px-6 sm:px-10 py-14 sm:py-20 space-y-10">
      {/* Header */}
      <div className="border-b border-[#B8926A]/30 pb-8 space-y-2">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A6A3F] font-sans">
          Arsip Koleksi Studio
        </p>
        <h1 className="font-heading text-4xl sm:text-5xl text-[#4E3626] tracking-wide">
          Katalog Mahar &amp; Seserahan
        </h1>
        <p className="text-sm text-[#6E5A4B] font-sans max-w-2xl">
          Pilih kategori atau tipe boks untuk menelusuri rangkaian yang tersedia di Shah Project.
        </p>
      </div>

      {/* Filter Tab Arsip */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#B8926A]/25 pb-3">
          <span className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans mr-2">
            Kategori:
          </span>
          {(["SEMUA", ProductCategory.MAHAR, ProductCategory.SESERAHAN] as const).map(
            (cat) => {
              const active = selectedCategory === cat;
              return (
                <Link
                  key={cat}
                  href={buildFilterUrl(cat, cat === ProductCategory.MAHAR ? "" : selectedBoxId)}
                  className={`px-4 py-1.5 text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors ${
                    active
                      ? "bg-[#4E3626] text-white font-medium"
                      : "text-[#7B5841] hover:text-[#2B211A] hover:bg-[#F2EBE1]"
                  }`}
                >
                  {cat === "SEMUA" ? "Semua Koleksi" : cat}
                </Link>
              );
            }
          )}
        </div>

        {selectedCategory !== ProductCategory.MAHAR && boxTypes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans mr-2">
              Tipe Boks:
            </span>
            <Link
              href={buildFilterUrl(selectedCategory, "")}
              className={`px-3.5 py-1 text-[11px] uppercase tracking-[0.12em] font-sans border rounded-full transition-colors ${
                !selectedBoxId
                  ? "border-[#4E3626] bg-[#F2EBE1] text-[#4E3626] font-medium"
                  : "border-[#B8926A]/35 text-[#7B5841] hover:border-[#4E3626]"
              }`}
            >
              Semua Boks
            </Link>
            {boxTypes.map((box) => {
              const active = selectedBoxId === box.id;
              return (
                <Link
                  key={box.id}
                  href={buildFilterUrl(selectedCategory, box.id)}
                  className={`px-3.5 py-1 text-[11px] uppercase tracking-[0.12em] font-sans border rounded-full transition-colors ${
                    active
                      ? "border-[#4E3626] bg-[#F2EBE1] text-[#4E3626] font-medium"
                      : "border-[#B8926A]/35 text-[#7B5841] hover:border-[#4E3626]"
                  }`}
                >
                  {box.name}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Grid Produk / Empty State */}
      {products.length === 0 ? (
        <div className="border border-[#B8926A]/35 bg-[#F2EBE1]/40 p-14 text-center rounded-3xl shadow-[var(--shadow-soft)] space-y-3">
          <p className="font-heading text-2xl text-[#4E3626]">
            Belum Ada Koleksi yang Sesuai
          </p>
          <p className="text-sm text-[#6E5A4B] font-sans max-w-md mx-auto">
            Tidak ditemukan koleksi pada filter yang dipilih. Silakan lihat seluruh koleksi yang tersedia.
          </p>
          <div className="pt-2">
            <Link
              href="/katalog"
              className="inline-flex items-center justify-center h-10 px-6 border border-[#4E3626] text-[#4E3626] hover:bg-[#4E3626] hover:text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors"
            >
              Tampilkan Semua Koleksi
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {products.map((product, idx) => (
            <FadeSection key={product.id} delayMs={(idx % 3) * 80}>
              <TiltedCardWrapper className="h-full">
                <Link
                  href={`/katalog/${product.id}`}
                  className="group border border-[#B8926A]/35 bg-[#FAF7F2] hover:border-[#4E3626]/65 rounded-3xl shadow-[var(--shadow-soft)] p-3.5 transition-colors flex flex-col h-full"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F2EBE1] border border-[#B8926A]/25 rounded-t-full">
                    <Image
                      src={product.imageUrl}
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      unoptimized={product.imageUrl.startsWith("data:")}
                    />
                  </div>

                  <div className="pt-4 px-2 pb-2 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.14em] text-[#8A6A3F] font-sans">
                        <span>{product.category}</span>
                        {product.boxType && (
                          <span className="text-[#7B5841] truncate">
                            {product.boxType.name}
                          </span>
                        )}
                      </div>
                      <h2 className="font-heading text-2xl text-[#2B211A] leading-snug">
                        {product.name}
                      </h2>
                      <p className="text-xs text-[#6E5A4B] font-sans line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#B8926A]/20 flex items-center justify-between">
                      <p className="text-sm font-medium text-[#4E3626] font-sans tabular-nums">
                        {formatRupiah(product.price)}
                      </p>
                      <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.14em] text-[#6E5A4B] group-hover:text-[#2B211A] font-sans transition-transform duration-300 group-hover:translate-x-1">
                        Lihat Detail &rarr;
                      </span>
                    </div>
                  </div>
                </Link>
              </TiltedCardWrapper>
            </FadeSection>
          ))}
        </div>
      )}
    </div>
  );
}
