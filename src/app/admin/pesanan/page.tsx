import { requireAdmin } from "@/lib/auth-guards";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { sweepExpiredOrders } from "@/lib/quota";
import { formatDateDisplay, formatDateTimeWIB } from "@/lib/time";
import { hasActiveOrVerifiedPayment } from "@/lib/order-notice";
import {
  AdminOrdersClient,
  type AdminOrderView,
} from "@/app/admin/pesanan/orders-client";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  try {
    await requireAdmin();
  } catch {
    redirect("/login");
  }

  await sweepExpiredOrders();

  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: {
          fullName: true,
          email: true,
          whatsapp: true,
        },
      },
      items: {
        include: {
          product: { select: { name: true, category: true } },
          boxType: { select: { name: true } },
        },
      },
      payments: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const orderViews: AdminOrderView[] = orders.map((order) => {
    const lastPayment = order.payments[0] ?? null;
    const needsRefund =
      order.status === "DIBATALKAN" &&
      !order.refundedAt &&
      hasActiveOrVerifiedPayment(order.payments);

    return {
      id: order.id,
      orderCode: order.orderCode,
      status: order.status,
      customerName: order.user.fullName,
      customerEmail: order.user.email,
      customerWhatsapp: order.user.whatsapp,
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
      cancelRequestReason: order.cancelRequestReason,
      cancelRequestRejectedAtStr: order.cancelRequestRejectedAt
        ? formatDateTimeWIB(order.cancelRequestRejectedAt)
        : null,
      cancelRequestRejectionNote: order.cancelRequestRejectionNote,
      needsRefund,
      items: order.items.map((item) => ({
        id: item.id,
        productName: item.product.name,
        category: item.product.category,
        boxTypeName: item.boxType?.name ?? null,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
      })),
      lastPayment: lastPayment
        ? {
            id: lastPayment.id,
            amount: lastPayment.amount,
            proofUrl: lastPayment.proofUrl,
            status: lastPayment.status,
            rejectionNote: lastPayment.rejectionNote,
            createdAtStr: formatDateTimeWIB(lastPayment.createdAt),
          }
        : null,
    };
  });

  return (
    <div className="space-y-8">
      <div className="border-b border-[#B8926A]/30 pb-6">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A6A3F] mb-1 font-sans">
          Operasional Studio
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl text-[#4E3626] tracking-wide">
          Manajemen Pesanan
        </h1>
        <p className="text-sm text-[#7B5841] mt-1 font-sans">
          Tinjau pengajuan pesanan, kunci kuota boks, verifikasi bukti pembayaran, dan kelola status pengerjaan.
        </p>
      </div>

      <AdminOrdersClient orders={orderViews} />
    </div>
  );
}
