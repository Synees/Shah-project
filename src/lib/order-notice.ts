import {
  CancelledBy,
  OrderStatus,
  PaymentVerificationStatus,
} from "@prisma/client";
import { formatDateTimeWIB } from "@/lib/time";

export type OrderNoticeTone = "info" | "warning" | "danger" | "success";

export interface OrderNotice {
  tone: OrderNoticeTone;
  title: string;
  text: string;
  showWhatsAppLink?: boolean;
}

export interface OrderNoticeInput {
  status: OrderStatus;
  totalAmount: number;
  cancelledAt: Date | string | null;
  cancelledBy: CancelledBy | null;
  cancelReason: string | null;
  cancelRequestedAt: Date | string | null;
  cancelRequestRejectedAt: Date | string | null;
  cancelRequestRejectionNote: string | null;
  rejectionReason: string | null;
  completedAt: Date | string | null;
  refundedAt: Date | string | null;
  hasActiveOrVerifiedPayment: boolean;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Fungsi murni penentu keterangan status pesanan untuk pelanggan (satu sumber kebenaran).
 * Dievaluasi berurutan: DIBATALKAN -> DITOLAK -> KEDALUWARSA -> SELESAI -> DIPROSES -> null.
 */
export function getOrderNotice(order: OrderNoticeInput): OrderNotice | null {
  if (order.status === OrderStatus.DIBATALKAN) {
    const cancelledDateStr = order.cancelledAt
      ? formatDateTimeWIB(order.cancelledAt)
      : "-";

    let mainText = "";
    if (order.cancelRequestedAt) {
      mainText = `Permintaan pembatalan disetujui studio pada ${cancelledDateStr}.`;
    } else if (order.cancelledBy === CancelledBy.CUSTOMER) {
      mainText = `Pesanan dibatalkan pada ${cancelledDateStr}.`;
    } else {
      mainText = `Pesanan dibatalkan oleh studio pada ${cancelledDateStr}.`;
      if (order.cancelReason) {
        mainText += ` Alasan: ${order.cancelReason}`;
      }
    }

    if (order.hasActiveOrVerifiedPayment) {
      const amountStr = formatRupiah(order.totalAmount);
      if (order.refundedAt) {
        mainText += ` Dana sebesar ${amountStr} telah dikembalikan pada ${formatDateTimeWIB(
          order.refundedAt
        )}.`;
      } else {
        mainText += ` Pengembalian dana sebesar ${amountStr} sedang diproses studio.`;
      }
    }

    return {
      tone: "info",
      title: "Pesanan Dibatalkan",
      text: mainText,
    };
  }

  if (order.status === OrderStatus.DITOLAK) {
    const reasonText = order.rejectionReason
      ? ` Alasan: ${order.rejectionReason}`
      : "";
    return {
      tone: "danger",
      title: "Pesanan Ditolak",
      text: `Pesanan ditolak studio.${reasonText}`,
    };
  }

  if (order.status === OrderStatus.KEDALUWARSA) {
    return {
      tone: "warning",
      title: "Pesanan Kedaluwarsa",
      text: "Batas waktu pembayaran telah lewat, pesanan dibatalkan otomatis.",
    };
  }

  if (order.status === OrderStatus.SELESAI) {
    const text = order.completedAt
      ? `Pesanan selesai pada ${formatDateTimeWIB(order.completedAt)}.`
      : "Pesanan selesai.";
    return {
      tone: "success",
      title: "Pesanan Selesai",
      text,
    };
  }

  if (order.status === OrderStatus.DIPROSES) {
    if (order.cancelRequestRejectedAt) {
      const rejectedDateStr = formatDateTimeWIB(order.cancelRequestRejectedAt);
      const note = order.cancelRequestRejectionNote || "-";
      return {
        tone: "warning",
        title: "Permintaan Pembatalan Ditolak",
        text: `Permintaan pembatalan Anda ditolak studio pada ${rejectedDateStr}. Alasan: ${note}. Pesanan tetap diproses.`,
        showWhatsAppLink: true,
      };
    }

    if (order.cancelRequestedAt) {
      const requestedDateStr = formatDateTimeWIB(order.cancelRequestedAt);
      return {
        tone: "info",
        title: "Permintaan Pembatalan Diajukan",
        text: `Permintaan pembatalan diajukan pada ${requestedDateStr} dan sedang ditinjau studio.`,
      };
    }
  }

  return null;
}

export function hasActiveOrVerifiedPayment(
  payments: Array<{ status: PaymentVerificationStatus }>
): boolean {
  return payments.some(
    (p) =>
      p.status === PaymentVerificationStatus.TERVERIFIKASI ||
      p.status === PaymentVerificationStatus.MENUNGGU_VERIFIKASI
  );
}
