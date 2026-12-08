import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sweepExpiredOrders } from "@/lib/quota";
import { formatDateDisplay, formatDateTimeWIB } from "@/lib/time";
import { siteConfig } from "@/lib/site-config";
import { createWhatsAppLink } from "@/lib/whatsapp";
import {
  CustomerOrdersClient,
  type BankAccountInfo,
  type CustomerOrderView,
} from "@/components/customer/customer-orders-client";

export const dynamic = "force-dynamic";

export default async function CustomerOrdersPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=%2Fpesanan");
  }

  // Jalankan lazy expiry saat halaman dimuat
  await sweepExpiredOrders();

  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        include: {
          product: { select: { name: true, category: true } },
          boxType: { select: { name: true } },
        },
      },
      payments: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  const orderViews: CustomerOrderView[] = orders.map((order) => {
    const lastPayment = order.payments[0] ?? null;
    return {
      id: order.id,
      orderCode: order.orderCode,
      status: order.status,
      eventDateStr: formatDateDisplay(order.eventDate),
      deliveryMethod: order.deliveryMethod,
      deliveryAddress: order.deliveryAddress,
      customNotes: order.customNotes,
      subtotal: order.subtotal,
      shippingCost: order.shippingCost,
      totalAmount: order.totalAmount,
      paymentDeadlineStr: order.paymentDeadline
        ? formatDateTimeWIB(order.paymentDeadline)
        : null,
      rejectionReason: order.rejectionReason,
      cancelRequestedAtStr: order.cancelRequestedAt
        ? formatDateTimeWIB(order.cancelRequestedAt)
        : null,
      lastPaymentStatus: lastPayment?.status ?? null,
      lastPaymentRejectionNote: lastPayment?.rejectionNote ?? null,
      items: order.items.map((item) => ({
        id: item.id,
        productName: item.product.name,
        category: item.product.category,
        boxTypeName: item.boxType?.name ?? null,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
      })),
    };
  });

  const bankInfo: BankAccountInfo = {
    bankName: process.env.BANK_NAME?.trim() ?? "",
    accountNumber: process.env.BANK_ACCOUNT_NUMBER?.trim() ?? "",
    accountHolder: process.env.BANK_ACCOUNT_HOLDER?.trim() ?? "",
    whatsappHref: siteConfig.whatsappNumber
      ? createWhatsAppLink(
          siteConfig.whatsappNumber,
          "Halo Shah Project, saya ingin menanyakan informasi rekening pembayaran pesanan."
        )
      : null,
  };

  return (
    <div className="max-w-5xl mx-auto px-6 sm:px-10 py-14 sm:py-20 space-y-10">
      <div className="border-b border-[#B8926A]/30 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#B8926A] font-sans">
            Riwayat &amp; Pembayaran
          </p>
          <h1 className="font-heading text-4xl sm:text-5xl text-[#4E3626] tracking-wide mt-1">
            Pesanan Saya
          </h1>
        </div>

        <Link
          href="/pesan"
          className="inline-flex items-center justify-center self-start sm:self-auto h-10 px-5 bg-[#4E3626] hover:bg-[#2B211A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-[2px] transition-colors"
        >
          + Ajukan Pesanan Baru
        </Link>
      </div>

      <CustomerOrdersClient orders={orderViews} bankInfo={bankInfo} />
    </div>
  );
}
