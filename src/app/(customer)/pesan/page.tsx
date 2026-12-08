import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { OrderFormClient } from "@/components/customer/order-form-client";

export const dynamic = "force-dynamic";

interface PesanPageProps {
  searchParams: Promise<{
    productId?: string;
  }>;
}

export default async function PesanPage({ searchParams }: PesanPageProps) {
  const params = await searchParams;
  const productId = params.productId?.trim() || "";

  const session = await auth();
  if (!session?.user?.id) {
    const target = productId
      ? `/pesan?productId=${encodeURIComponent(productId)}`
      : "/pesan";
    redirect(`/login?callbackUrl=${encodeURIComponent(target)}`);
  }

  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
    include: {
      boxType: {
        select: { name: true },
      },
    },
  });

  const options = products.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    price: p.price,
    boxTypeName: p.boxType?.name ?? null,
  }));

  return (
    <div className="max-w-4xl mx-auto px-6 sm:px-10 py-14 sm:py-20 space-y-10">
      <div className="border-b border-[#B8926A]/30 pb-6 space-y-2">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#B8926A] font-sans">
          Formulir Pengajuan
        </p>
        <h1 className="font-heading text-4xl sm:text-5xl text-[#4E3626] tracking-wide">
          Ajukan Pemesanan
        </h1>
        <p className="text-sm text-[#6E5A4B] font-sans">
          Lengkapi pilihan koleksi, tanggal acara, serta metode serah terima untuk ditinjau oleh tim studio.
        </p>
      </div>

      <OrderFormClient products={options} initialProductId={productId} />
    </div>
  );
}
