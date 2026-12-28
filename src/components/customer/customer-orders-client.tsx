"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import {
  DeliveryMethod,
  OrderStatus,
  PaymentVerificationStatus,
} from "@prisma/client";
import { compressImage } from "@/lib/compress-image";
import {
  cancelOrderAction,
  uploadPaymentProofAction,
} from "@/app/actions/order";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import type { OrderNotice } from "@/lib/order-notice";

export interface CustomerOrderItemView {
  id: string;
  productName: string;
  category: string;
  boxTypeName: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface CustomerOrderView {
  id: string;
  orderCode: string;
  status: OrderStatus;
  eventDateStr: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  customNotes: string | null;
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  paymentDeadlineStr: string | null;
  notice: OrderNotice | null;
  canRequestCancel: boolean;
  lastPaymentStatus: PaymentVerificationStatus | null;
  lastPaymentRejectionNote: string | null;
  items: CustomerOrderItemView[];
}

export interface BankAccountInfo {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  whatsappHref: string | null;
}

interface CustomerOrdersClientProps {
  orders: CustomerOrderView[];
  bankInfo: BankAccountInfo;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

const STATUS_BADGE: Record<OrderStatus, { label: string; className: string }> = {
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
    className: "bg-[#FAF7F2] border-[#B8926A]/55 text-[#7B5841]",
  },
  MENUNGGU_VERIFIKASI_PEMBAYARAN: {
    label: "Menunggu Verifikasi Bayar",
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

export function CustomerOrdersClient({
  orders,
  bankInfo,
}: CustomerOrdersClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [uploadingOrderId, setUploadingOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<CustomerOrderView | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const hasBankInfo = Boolean(
    bankInfo.bankName && bankInfo.accountNumber && bankInfo.accountHolder
  );

  async function handleProofUpload(
    orderId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setSuccess(null);
    setUploadingOrderId(orderId);

    try {
      const compressed = await compressImage(file, {
        maxSizeMB: 0.25,
        maxWidthOrHeight: 1280,
        fileType: "image/webp",
      });

      const fd = new FormData();
      fd.append("file", compressed);

      const uploadRes = await fetch("/api/upload/payment", {
        method: "POST",
        body: fd,
      });

      const uploadJson = (await uploadRes.json()) as {
        url?: string;
        error?: string;
      };

      if (!uploadRes.ok || !uploadJson.url) {
        throw new Error(uploadJson.error ?? "Gagal mengunggah bukti pembayaran.");
      }

      const actionRes = await uploadPaymentProofAction(orderId, uploadJson.url);
      if (!actionRes.ok) {
        throw new Error(actionRes.error ?? "Gagal menyimpan bukti pembayaran.");
      }

      setSuccess("Bukti pembayaran berhasil diunggah dan menunggu verifikasi studio.");
      router.refresh();
    } catch (err) {
      setError((err as Error).message || "Terjadi kesalahan saat mengunggah bukti.");
    } finally {
      setUploadingOrderId(null);
      e.target.value = "";
    }
  }

  function handleConfirmCancel() {
    if (!cancelTarget) return;
    const target = cancelTarget;

    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const res = await cancelOrderAction(
        target.id,
        target.status === OrderStatus.DIPROSES ? cancelReason : undefined
      );
      if (res.ok) {
        setSuccess(
          target.status === OrderStatus.DIPROSES
            ? `Permintaan pembatalan untuk ${target.orderCode} telah dikirim ke studio.`
            : `Pesanan ${target.orderCode} berhasil dibatalkan.`
        );
        setCancelTarget(null);
        setCancelReason("");
        router.refresh();
      } else {
        setError(res.error ?? "Gagal membatalkan pesanan.");
        setCancelTarget(null);
      }
    });
  }

  if (orders.length === 0) {
    return (
      <div className="border border-[#B8926A]/35 bg-[#F2EBE1]/45 p-12 text-center rounded-2xl shadow-[var(--shadow-soft)] space-y-2">
        <p className="font-heading text-2xl text-[#4E3626]">
          Belum Ada Pesanan
        </p>
        <p className="text-sm text-[#6E5A4B] font-sans">
          Pengajuan pesanan mahar atau boks seserahan Anda akan muncul di halaman ini.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {success && (
        <div className="p-4 bg-[#F2EBE1] border-l-2 border-[#7B5841] text-xs text-[#2B211A] font-sans">
          {success}
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border-l-2 border-red-500 text-xs text-red-800 font-sans">
          {error}
        </div>
      )}

      <div className="space-y-6">
        {orders.map((order) => {
          const badge = STATUS_BADGE[order.status];
          const canUploadProof =
            order.status === OrderStatus.MENUNGGU_PEMBAYARAN;
          const canCancelDirect =
            order.status === OrderStatus.MENUNGGU_KONFIRMASI ||
            order.status === OrderStatus.MENUNGGU_PEMBAYARAN ||
            order.status === OrderStatus.MENUNGGU_VERIFIKASI_PEMBAYARAN;
          const canRequestCancel = order.canRequestCancel;

          return (
            <article
              key={order.id}
              className="border border-[#B8926A]/35 bg-[#FAF7F2] rounded-2xl shadow-[var(--shadow-soft)] overflow-hidden divide-y divide-[#B8926A]/25"
            >
              {/* Header */}
              <div className="px-6 py-4 bg-[#F2EBE1]/55 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-[#2B211A] font-sans tabular-nums">
                    {order.orderCode}
                  </p>
                  <p className="text-xs text-[#6E5A4B] font-sans">
                    Tanggal Acara: {order.eventDateStr}
                  </p>
                </div>

                <span
                  className={`inline-block self-start sm:self-auto px-3 py-1 text-[10px] uppercase tracking-[0.12em] font-sans border rounded-[2px] ${badge.className}`}
                >
                  {badge.label}
                </span>
              </div>

              {/* Rincian Item */}
              <div className="px-6 py-4 space-y-3">
                <div className="divide-y divide-[#B8926A]/20">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="py-2 flex items-center justify-between gap-4 text-xs font-sans"
                    >
                      <div>
                        <p className="font-medium text-[#2B211A]">
                          {item.productName} &times; {item.quantity}
                        </p>
                        <p className="text-[#7B5841]">
                          {item.category}
                          {item.boxTypeName ? ` • ${item.boxTypeName}` : ""}
                        </p>
                      </div>
                      <p className="text-[#2B211A] tabular-nums font-medium">
                        {formatRupiah(item.subtotal)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#B8926A]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-sans">
                  <div className="text-[#6E5A4B] space-y-0.5">
                    <p>
                      Metode:{" "}
                      {order.deliveryMethod === DeliveryMethod.AMBIL_SENDIRI
                        ? "Ambil Sendiri di Studio"
                        : `Diantar (${order.deliveryAddress ?? "-"})`}
                    </p>
                    {order.customNotes && <p>Catatan: {order.customNotes}</p>}
                  </div>

                  <div className="text-left sm:text-right space-y-0.5">
                    <p className="text-[#6E5A4B] tabular-nums">
                      Ongkir: {formatRupiah(order.shippingCost)}
                    </p>
                    <p className="text-sm font-semibold text-[#4E3626] tabular-nums">
                      Total: {formatRupiah(order.totalAmount)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Info Pembayaran / Keterangan Status / Pembatalan */}
              {(order.notice ||
                canUploadProof ||
                canCancelDirect ||
                canRequestCancel) && (
                <div className="px-6 py-4 bg-[#FAF7F2] space-y-4">
                  {order.notice && (
                    <div
                      className={`text-xs border-l-2 p-3 font-sans space-y-1 ${
                        order.notice.tone === "danger"
                          ? "text-red-800 bg-red-50 border-red-400"
                          : order.notice.tone === "warning"
                          ? "text-[#4E3626] bg-[#F2EBE1] border-[#B8926A]"
                          : order.notice.tone === "success"
                          ? "text-emerald-900 bg-emerald-50 border-emerald-400"
                          : "text-[#4E3626] bg-[#F2EBE1]/70 border-[#B8926A]"
                      }`}
                    >
                      <p className="font-semibold">{order.notice.title}</p>
                      <p>{order.notice.text}</p>
                      {order.notice.showWhatsAppLink && bankInfo.whatsappHref && (
                        <p className="pt-1">
                          <a
                            href={bankInfo.whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-4 font-medium text-[#4E3626] hover:text-[#2B211A]"
                          >
                            Hubungi studio via WhatsApp
                          </a>
                        </p>
                      )}
                    </div>
                  )}

                  {canUploadProof && (
                    <div className="border border-[#B8926A]/35 bg-[#F2EBE1]/45 p-4 rounded-2xl space-y-3">
                      {order.paymentDeadlineStr && (
                        <p className="text-xs text-[#4E3626] font-sans font-medium">
                          Batas waktu pembayaran: {order.paymentDeadlineStr}
                        </p>
                      )}

                      {order.lastPaymentStatus ===
                        PaymentVerificationStatus.DITOLAK &&
                        order.lastPaymentRejectionNote && (
                          <p className="text-xs text-red-700 bg-red-50 border-l-2 border-red-400 p-2.5 font-sans">
                            Bukti pembayaran sebelumnya ditolak:{" "}
                            {order.lastPaymentRejectionNote}. Silakan unggah ulang bukti yang valid.
                          </p>
                        )}

                      <div className="text-xs text-[#2B211A] font-sans space-y-1">
                        <p className="text-[10px] uppercase tracking-[0.16em] text-[#6E5A4B]">
                          Informasi Transfer
                        </p>
                        {hasBankInfo ? (
                          <p>
                            {bankInfo.bankName} &mdash;{" "}
                            <span className="font-semibold tabular-nums">
                              {bankInfo.accountNumber}
                            </span>{" "}
                            a.n. {bankInfo.accountHolder}
                          </p>
                        ) : bankInfo.whatsappHref ? (
                          <p>
                            Informasi rekening tersedia melalui{" "}
                            <a
                              href={bankInfo.whatsappHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline text-[#4E3626]"
                            >
                              WhatsApp Studio
                            </a>
                            .
                          </p>
                        ) : (
                          <p className="text-[#7B5841]">
                            Informasi rekening akan disampaikan oleh admin studio.
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="inline-flex items-center gap-2 h-10 px-5 bg-[#4E3626] hover:bg-[#2B211A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingOrderId === order.id
                            ? "Mengunggah Bukti..."
                            : "Unggah Bukti Pembayaran"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={uploadingOrderId === order.id}
                            onChange={(e) => handleProofUpload(order.id, e)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {(canCancelDirect || canRequestCancel) && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          setCancelReason("");
                          setCancelTarget(order);
                        }}
                        className="text-[11px] uppercase tracking-[0.14em] text-red-700 hover:text-red-950 border-b border-red-300 hover:border-red-700 pb-0.5 font-sans transition-colors cursor-pointer"
                      >
                        {canRequestCancel
                          ? "Ajukan Pembatalan"
                          : "Batalkan Pesanan"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      <ConfirmModal
        isOpen={Boolean(cancelTarget)}
        title={
          cancelTarget?.status === OrderStatus.DIPROSES
            ? "Ajukan Pembatalan Pesanan"
            : "Batalkan Pesanan"
        }
        confirmLabel={
          cancelTarget?.status === OrderStatus.DIPROSES
            ? "Ajukan pembatalan"
            : "Batalkan pesanan"
        }
        variant="destructive"
        description={
          <div className="space-y-3">
            <p>
              Apakah Anda yakin ingin{" "}
              {cancelTarget?.status === OrderStatus.DIPROSES
                ? "mengajukan pembatalan untuk"
                : "membatalkan"}{" "}
              pesanan{" "}
              <span className="font-semibold text-[#4E3626]">
                {cancelTarget?.orderCode}
              </span>
              ?
            </p>
            {cancelTarget?.status === OrderStatus.DIPROSES && (
              <textarea
                rows={2}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Alasan pembatalan (opsional)"
                className="w-full bg-[#FAF7F2] border border-[#B8926A]/45 rounded-xl p-2.5 text-xs text-[#2B211A] outline-none focus:border-[#4E3626] font-sans"
              />
            )}
          </div>
        }
        isLoading={isPending}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
