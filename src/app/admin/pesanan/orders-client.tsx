"use client";

import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  DeliveryMethod,
  OrderStatus,
  PaymentVerificationStatus,
} from "@prisma/client";
import {
  approveCancelAdminAction,
  approveOrderAdminAction,
  completeOrderAdminAction,
  markRefundedAdminAction,
  rejectCancelAdminAction,
  rejectOrderAdminAction,
  rejectPaymentAdminAction,
  verifyPaymentAdminAction,
} from "@/lib/actions/admin-order";
import { createWhatsAppLink } from "@/lib/whatsapp";
import { ConfirmModal } from "@/components/ui/confirm-modal";

export interface AdminOrderItemView {
  id: string;
  productName: string;
  category: string;
  boxTypeName: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface AdminPaymentView {
  id: string;
  amount: number;
  proofUrl: string;
  status: PaymentVerificationStatus;
  rejectionNote: string | null;
  createdAtStr: string;
}

export interface AdminOrderView {
  id: string;
  orderCode: string;
  status: OrderStatus;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string | null;
  eventDateStr: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  customNotes: string | null;
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  paymentDeadlineStr: string | null;
  rejectionReason: string | null;
  cancelRequestedAtStr: string | null;
  cancelRequestReason: string | null;
  cancelRequestRejectedAtStr: string | null;
  cancelRequestRejectionNote: string | null;
  needsRefund: boolean;
  items: AdminOrderItemView[];
  lastPayment: AdminPaymentView | null;
}

interface AdminOrdersClientProps {
  orders: AdminOrderView[];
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
    label: "Verifikasi Pembayaran",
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

type FilterTab = "SEMUA" | OrderStatus;

type ConfirmActionState =
  | { type: "complete"; order: AdminOrderView }
  | { type: "approveCancel"; order: AdminOrderView }
  | { type: "verifyPayment"; order: AdminOrderView; paymentId: string }
  | null;

export function AdminOrdersClient({ orders }: AdminOrdersClientProps) {
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState<FilterTab>("SEMUA");
  const [shippingInputs, setShippingInputs] = useState<Record<string, string>>({});
  const [rejectModal, setRejectModal] = useState<{
    type: "order" | "payment" | "cancelRequest";
    order: AdminOrderView;
    paymentId?: string;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [confirmAction, setConfirmAction] = useState<ConfirmActionState>(null);
  const [refundTarget, setRefundTarget] = useState<AdminOrderView | null>(null);
  const [refundNote, setRefundNote] = useState("");
  const [previewProof, setPreviewProof] = useState<{
    url: string;
    orderCode: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const hasCustomModalOpen = Boolean(previewProof || rejectModal || refundTarget);
  useEffect(() => {
    if (!hasCustomModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) {
        setPreviewProof(null);
        setRejectModal(null);
        setRefundTarget(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [hasCustomModalOpen, isPending]);

  const filteredOrders = orders.filter((o) =>
    selectedFilter === "SEMUA" ? true : o.status === selectedFilter
  );

  function handleApproveOrder(order: AdminOrderView) {
    setError(null);
    setSuccess(null);
    const shippingCost =
      order.deliveryMethod === DeliveryMethod.AMBIL_SENDIRI
        ? 0
        : Number(shippingInputs[order.id] ?? "0") || 0;

    startTransition(async () => {
      const res = await approveOrderAdminAction(order.id, shippingCost);
      if (res.ok) {
        setSuccess(
          `Pesanan ${order.orderCode} disetujui dan kuota boks telah dikunci.`
        );
        router.refresh();
      } else {
        setError(res.error ?? "Gagal menyetujui pesanan.");
      }
    });
  }

  function handleRejectSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rejectModal) return;

    setError(null);
    setSuccess(null);

    startTransition(async () => {
      const res =
        rejectModal.type === "order"
          ? await rejectOrderAdminAction(rejectModal.order.id, rejectReason)
          : rejectModal.type === "payment"
          ? await rejectPaymentAdminAction(
              rejectModal.order.id,
              rejectModal.paymentId ?? "",
              rejectReason
            )
          : await rejectCancelAdminAction(rejectModal.order.id, rejectReason);

      if (res.ok) {
        setSuccess(
          rejectModal.type === "order"
            ? `Pesanan ${rejectModal.order.orderCode} telah ditolak.`
            : rejectModal.type === "payment"
            ? `Bukti pembayaran untuk ${rejectModal.order.orderCode} ditolak.`
            : `Permintaan pembatalan untuk ${rejectModal.order.orderCode} ditolak.`
        );
        setRejectModal(null);
        setRejectReason("");
        router.refresh();
      } else {
        setError(res.error ?? "Gagal memproses penolakan.");
      }
    });
  }

  function handleExecuteConfirm() {
    if (!confirmAction) return;

    setError(null);
    setSuccess(null);

    startTransition(async () => {
      let res;
      if (confirmAction.type === "complete") {
        res = await completeOrderAdminAction(confirmAction.order.id);
      } else if (confirmAction.type === "approveCancel") {
        res = await approveCancelAdminAction(confirmAction.order.id);
      } else {
        res = await verifyPaymentAdminAction(
          confirmAction.order.id,
          confirmAction.paymentId
        );
      }

      if (res.ok) {
        setSuccess(
          `Status pesanan ${confirmAction.order.orderCode} berhasil diperbarui.`
        );
        setConfirmAction(null);
        router.refresh();
      } else {
        setError(res.error ?? "Gagal memperbarui status pesanan.");
        setConfirmAction(null);
      }
    });
  }

  function handleRefundSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!refundTarget) return;

    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const res = await markRefundedAdminAction(refundTarget.id, refundNote);
      if (res.ok) {
        setSuccess(
          `Pengembalian dana untuk ${refundTarget.orderCode} berhasil ditandai.`
        );
        setRefundTarget(null);
        setRefundNote("");
        router.refresh();
      } else {
        setError(res.error ?? "Gagal menandai pengembalian dana.");
      }
    });
  }

  function buildOrderWhatsAppHref(order: AdminOrderView): string | null {
    if (!order.customerWhatsapp) return null;
    const statusLabel = STATUS_BADGE[order.status].label;
    const message = `Halo Kak ${order.customerName}, kami dari *Shah Project* menginformasikan update pesanan *${order.orderCode}* (Acara: ${order.eventDateStr}). Status saat ini: *${statusLabel}*. Total: ${formatRupiah(order.totalAmount)}.`;
    return createWhatsAppLink(order.customerWhatsapp, message);
  }

  const filterTabs: Array<{ key: FilterTab; label: string }> = [
    { key: "SEMUA", label: "Semua" },
    { key: OrderStatus.MENUNGGU_KONFIRMASI, label: "Menunggu Konfirmasi" },
    { key: OrderStatus.MENUNGGU_PEMBAYARAN, label: "Menunggu Bayar" },
    { key: OrderStatus.MENUNGGU_VERIFIKASI_PEMBAYARAN, label: "Verifikasi Bayar" },
    { key: OrderStatus.DIPROSES, label: "Diproses" },
    { key: OrderStatus.SELESAI, label: "Selesai" },
    { key: OrderStatus.DITOLAK, label: "Ditolak" },
    { key: OrderStatus.DIBATALKAN, label: "Dibatalkan" },
  ];

  return (
    <div className="space-y-6">
      {success && (
        <div className="page-enter p-4 bg-[#F2EBE1] border-l-2 border-[#7B5841] text-xs text-[#2B211A] font-sans flex items-center justify-between">
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess(null)}
            className="text-[#6E5A4B] hover:text-[#2B211A] ml-4 cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {error && (
        <div className="page-enter p-4 bg-red-50 border-l-2 border-red-500 text-xs text-red-800 font-sans flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-red-600 hover:text-red-900 ml-4 cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {/* Filter Status */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#B8926A]/25 pb-3">
        {filterTabs.map((tab) => {
          const active = selectedFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSelectedFilter(tab.key)}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] font-sans rounded-full transition-colors cursor-pointer ${
                active
                  ? "bg-[#4E3626] text-white font-medium"
                  : "text-[#7B5841] hover:text-[#2B211A] hover:bg-[#F2EBE1]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Daftar Pesanan */}
      {filteredOrders.length === 0 ? (
        <div className="border border-[#B8926A]/35 bg-[#FAF7F2] p-12 text-center rounded-2xl shadow-[var(--shadow-soft)]">
          <p className="font-heading text-2xl text-[#4E3626]">
            Tidak Ada Pesanan
          </p>
          <p className="text-xs text-[#7B5841] font-sans mt-1">
            Belum ada pesanan pada kategori status ini.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredOrders.map((order) => {
            const badge = STATUS_BADGE[order.status];
            return (
              <article
                key={order.id}
                className="border border-[#B8926A]/35 bg-[#FAF7F2] rounded-2xl shadow-[var(--shadow-soft)] divide-y divide-[#B8926A]/25"
              >
                {/* Header */}
                <div className="px-6 py-4 bg-[#F2EBE1]/55 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-semibold text-[#2B211A] font-sans tabular-nums">
                        {order.orderCode}
                      </span>
                      <span className="text-xs text-[#6E5A4B] font-sans">
                        &bull; {order.customerName} ({order.customerEmail})
                      </span>
                      {order.customerWhatsapp && (
                        <span className="text-xs text-[#7B5841] font-sans tabular-nums">
                          &bull; {order.customerWhatsapp}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6E5A4B] font-sans">
                      Tanggal Acara: {order.eventDateStr}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    {order.status === OrderStatus.DIPROSES &&
                      order.cancelRequestedAtStr &&
                      !order.cancelRequestRejectedAtStr && (
                        <span className="inline-block px-3 py-1 text-[10px] uppercase tracking-[0.12em] font-sans border rounded-full bg-amber-50 border-amber-300 text-amber-900">
                          Ada permintaan pembatalan
                        </span>
                      )}
                    {order.needsRefund && (
                      <span className="inline-block px-3 py-1 text-[10px] uppercase tracking-[0.12em] font-sans border rounded-full bg-red-50 border-red-300 text-red-800">
                        Refund belum dilakukan
                      </span>
                    )}
                    <span
                      className={`inline-block px-3 py-1 text-[10px] uppercase tracking-[0.12em] font-sans border rounded-full ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                </div>

                {/* Detail Item & Pengiriman */}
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
                      {order.paymentDeadlineStr &&
                        order.status === OrderStatus.MENUNGGU_PEMBAYARAN && (
                          <p className="text-[#4E3626] font-medium">
                            Tenggat Bayar: {order.paymentDeadlineStr}
                          </p>
                        )}
                    </div>

                    <div className="text-left sm:text-right space-y-0.5">
                      <p className="text-[#6E5A4B] tabular-nums">
                        Subtotal: {formatRupiah(order.subtotal)} &bull; Ongkir:{" "}
                        {formatRupiah(order.shippingCost)}
                      </p>
                      <p className="text-sm font-semibold text-[#4E3626] tabular-nums">
                        Total: {formatRupiah(order.totalAmount)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Aksi Kontekstual */}
                {(order.status === OrderStatus.MENUNGGU_KONFIRMASI ||
                  order.status === OrderStatus.MENUNGGU_VERIFIKASI_PEMBAYARAN ||
                  order.status === OrderStatus.DIPROSES ||
                  order.needsRefund ||
                  order.customerWhatsapp) && (
                  <div className="px-6 py-4 bg-[#FAF7F2] space-y-4">
                    {order.customerWhatsapp && (
                      <div className="flex justify-end">
                        <a
                          href={buildOrderWhatsAppHref(order) ?? "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#4E3626] hover:text-[#2B211A] border border-[#B8926A]/50 hover:border-[#4E3626] px-3.5 py-1.5 rounded-full font-sans transition-colors"
                        >
                          Kirim Update via WhatsApp &rarr;
                        </a>
                      </div>
                    )}

                    {order.needsRefund && (
                      <div className="p-3 bg-red-50 border-l-2 border-red-400 text-xs text-red-800 font-sans flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <span>
                          Pesanan dibatalkan dan memiliki pembayaran aktif. Segera lakukan transfer refund lalu tandai di sini.
                        </span>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            setRefundNote("");
                            setRefundTarget(order);
                          }}
                          className="h-9 px-4 bg-[#4E3626] hover:bg-[#2B211A] text-white text-[11px] uppercase tracking-[0.12em] font-sans rounded-full cursor-pointer flex-shrink-0"
                        >
                          Tandai Sudah Dikembalikan
                        </button>
                      </div>
                    )}
                    {/* Status: MENUNGGU_KONFIRMASI */}
                    {order.status === OrderStatus.MENUNGGU_KONFIRMASI && (
                      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        {order.deliveryMethod === DeliveryMethod.DIANTAR ? (
                          <div className="space-y-1">
                            <label className="block text-[10px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
                              Input Ongkos Kirim (IDR)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={1000}
                              value={shippingInputs[order.id] ?? "0"}
                              onChange={(e) =>
                                setShippingInputs((prev) => ({
                                  ...prev,
                                  [order.id]: e.target.value,
                                }))
                              }
                              className="h-10 w-48 bg-[#FAF7F2] border border-[#B8926A]/45 rounded-full px-3 text-sm text-[#2B211A] tabular-nums outline-none focus:border-[#4E3626] font-sans"
                            />
                          </div>
                        ) : (
                          <p className="text-xs text-[#7B5841] font-sans">
                            Ambil sendiri di studio (ongkir Rp 0).
                          </p>
                        )}

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                              setRejectReason("");
                              setRejectModal({ type: "order", order });
                            }}
                            className="h-10 px-4 border border-red-300 text-red-700 hover:bg-red-50 text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer"
                          >
                            Tolak Pesanan
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleApproveOrder(order)}
                            className="h-10 px-5 bg-[#4E3626] hover:bg-[#2B211A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer"
                          >
                            Setujui &amp; Kunci Kuota
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Status: MENUNGGU_VERIFIKASI_PEMBAYARAN */}
                    {order.status ===
                      OrderStatus.MENUNGGU_VERIFIKASI_PEMBAYARAN &&
                      order.lastPayment && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewProof({
                                  url: order.lastPayment!.proofUrl,
                                  orderCode: order.orderCode,
                                })
                              }
                              className="text-xs text-[#4E3626] underline underline-offset-4 hover:text-[#2B211A] font-sans cursor-pointer"
                            >
                              Lihat Pratinjau Bukti Pembayaran
                            </button>
                            <span className="text-[11px] text-[#7B5841] font-sans">
                              Diunggah: {order.lastPayment.createdAtStr}
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => {
                                setRejectReason("");
                                setRejectModal({
                                  type: "payment",
                                  order,
                                  paymentId: order.lastPayment!.id,
                                });
                              }}
                              className="h-10 px-4 border border-red-300 text-red-700 hover:bg-red-50 text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer"
                            >
                              Tolak Bukti
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                setConfirmAction({
                                  type: "verifyPayment",
                                  order,
                                  paymentId: order.lastPayment!.id,
                                })
                              }
                              className="h-10 px-5 bg-[#4E3626] hover:bg-[#2B211A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer"
                            >
                              Verifikasi Pembayaran
                            </button>
                          </div>
                        </div>
                      )}

                    {/* Status: DIPROSES */}
                    {order.status === OrderStatus.DIPROSES && (
                      <div className="space-y-3">
                        {order.cancelRequestedAtStr &&
                          !order.cancelRequestRejectedAtStr && (
                            <div className="p-3 bg-[#F2EBE1] border-l-2 border-[#B8926A] text-xs text-[#4E3626] font-sans flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div>
                                <p className="font-medium">
                                  Klien mengajukan pembatalan pada{" "}
                                  {order.cancelRequestedAtStr}
                                </p>
                                {order.cancelRequestReason && (
                                  <p className="text-[#6E5A4B] mt-0.5">
                                    Alasan: {order.cancelRequestReason}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() => {
                                    setRejectReason("");
                                    setRejectModal({
                                      type: "cancelRequest",
                                      order,
                                    });
                                  }}
                                  className="h-9 px-4 border border-[#B8926A]/55 bg-[#FAF7F2] text-[#4E3626] hover:border-[#4E3626] text-[11px] uppercase tracking-[0.12em] font-sans rounded-full cursor-pointer"
                                >
                                  Tolak Permintaan
                                </button>
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() =>
                                    setConfirmAction({
                                      type: "approveCancel",
                                      order,
                                    })
                                  }
                                  className="h-9 px-4 border border-red-300 bg-[#FAF7F2] text-red-700 hover:bg-red-50 text-[11px] uppercase tracking-[0.12em] font-sans rounded-full cursor-pointer"
                                >
                                  Setujui Pembatalan
                                </button>
                              </div>
                            </div>
                          )}

                        {order.cancelRequestRejectedAtStr && (
                          <p className="text-xs text-[#6E5A4B] bg-[#F2EBE1]/50 border-l-2 border-[#B8926A] p-3 font-sans">
                            Permintaan pembatalan telah ditolak pada{" "}
                            {order.cancelRequestRejectedAtStr}
                            {order.cancelRequestRejectionNote
                              ? ` (${order.cancelRequestRejectionNote})`
                              : ""}
                            .
                          </p>
                        )}

                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={
                              isPending ||
                              Boolean(
                                order.cancelRequestedAtStr &&
                                  !order.cancelRequestRejectedAtStr
                              )
                            }
                            onClick={() =>
                              setConfirmAction({ type: "complete", order })
                            }
                            className="h-10 px-5 bg-[#4E3626] hover:bg-[#2B211A] disabled:bg-[#B8926A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed"
                          >
                            Tandai Selesai
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Pratinjau Bukti Bayar Khusus Admin (Portal ke document.body) */}
      {previewProof &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Bukti pembayaran pesanan ${previewProof.orderCode}`}
            onClick={() => setPreviewProof(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="page-enter w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#FAF7F2] border border-[#B8926A]/45 rounded-2xl shadow-[var(--shadow-soft)] p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#B8926A]/30 pb-3">
                <h3 className="font-heading text-2xl text-[#4E3626]">
                  Bukti Pembayaran &bull; {previewProof.orderCode}
                </h3>
                <button
                  type="button"
                  onClick={() => setPreviewProof(null)}
                  className="text-xs uppercase tracking-wider text-[#6E5A4B] hover:text-[#2B211A] cursor-pointer"
                >
                  Tutup [x]
                </button>
              </div>
              <div className="relative w-full h-[70vh] max-h-[80vh] bg-[#F2EBE1] border border-[#B8926A]/30 rounded-xl overflow-hidden">
                <Image
                  src={previewProof.url}
                  alt={`Bukti transfer pembayaran untuk pesanan ${previewProof.orderCode}`}
                  fill
                  className="object-contain"
                  sizes="512px"
                />
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Modal Penolakan Pesanan / Bukti / Permintaan Pembatalan */}
      {rejectModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => {
              if (!isPending) setRejectModal(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          >
            <form
              onSubmit={handleRejectSubmit}
              onClick={(e) => e.stopPropagation()}
              className="page-enter w-full max-w-md max-h-[90vh] overflow-y-auto bg-[#FAF7F2] border border-[#B8926A]/45 rounded-2xl shadow-[var(--shadow-soft)] p-6 space-y-5"
            >
              <h3 className="font-heading text-2xl text-[#4E3626]">
                {rejectModal.type === "order"
                  ? `Tolak Pesanan ${rejectModal.order.orderCode}`
                  : rejectModal.type === "payment"
                  ? `Tolak Bukti ${rejectModal.order.orderCode}`
                  : `Tolak Permintaan ${rejectModal.order.orderCode}`}
              </h3>
              <div className="space-y-1.5">
                <label className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
                  Alasan Penolakan <span className="text-red-700">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Tuliskan alasan penolakan yang jelas untuk klien."
                  className="w-full bg-[#FAF7F2] border border-[#B8926A]/45 rounded-xl p-3 text-sm text-[#2B211A] outline-none focus:border-[#4E3626] font-sans"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setRejectModal(null)}
                  className="h-10 px-4 text-[11px] uppercase tracking-[0.14em] text-[#6E5A4B] font-sans cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="h-10 px-5 bg-red-700 hover:bg-red-800 text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full cursor-pointer"
                >
                  {isPending
                    ? "Memproses..."
                    : rejectModal.type === "order"
                    ? "Tolak pesanan"
                    : rejectModal.type === "payment"
                    ? "Tolak bukti"
                    : "Tolak permintaan"}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Modal Tandai Refund */}
      {refundTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => {
              if (!isPending) setRefundTarget(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          >
            <form
              onSubmit={handleRefundSubmit}
              onClick={(e) => e.stopPropagation()}
              className="page-enter w-full max-w-md max-h-[90vh] overflow-y-auto bg-[#FAF7F2] border border-[#B8926A]/45 rounded-2xl shadow-[var(--shadow-soft)] p-6 space-y-5"
            >
              <h3 className="font-heading text-2xl text-[#4E3626]">
                Tandai Refund {refundTarget.orderCode}
              </h3>
              <div className="space-y-1.5">
                <label className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
                  Catatan / Referensi Transfer (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={refundNote}
                  onChange={(e) => setRefundNote(e.target.value)}
                  placeholder="Contoh: Transfer BCA Ref #123456"
                  className="w-full bg-[#FAF7F2] border border-[#B8926A]/45 rounded-xl p-3 text-sm text-[#2B211A] outline-none focus:border-[#4E3626] font-sans"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setRefundTarget(null)}
                  className="h-10 px-4 text-[11px] uppercase tracking-[0.14em] text-[#6E5A4B] font-sans cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="h-10 px-5 bg-[#4E3626] hover:bg-[#2B211A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full cursor-pointer"
                >
                  {isPending ? "Menyimpan..." : "Simpan Status Refund"}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* ConfirmModal untuk Aksi Kritis */}
      <ConfirmModal
        isOpen={Boolean(confirmAction)}
        title={
          confirmAction?.type === "verifyPayment"
            ? "Verifikasi Pembayaran"
            : confirmAction?.type === "approveCancel"
            ? "Setujui Pembatalan"
            : "Selesaikan Pesanan"
        }
        confirmLabel={
          confirmAction?.type === "verifyPayment"
            ? "Ya, verifikasi"
            : confirmAction?.type === "approveCancel"
            ? "Setujui pembatalan"
            : "Tandai selesai"
        }
        variant={
          confirmAction?.type === "approveCancel" ? "destructive" : "default"
        }
        description={
          confirmAction?.type === "verifyPayment" ? (
            <>
              Konfirmasi bahwa bukti pembayaran untuk{" "}
              <span className="font-semibold text-[#4E3626]">
                {confirmAction.order.orderCode}
              </span>{" "}
              telah diterima dan pesanan siap diproses?
            </>
          ) : confirmAction?.type === "approveCancel" ? (
            <>
              Setujui permintaan pembatalan pesanan{" "}
              <span className="font-semibold text-[#4E3626]">
                {confirmAction.order.orderCode}
              </span>
              ?
            </>
          ) : (
            <>
              Tandai pesanan{" "}
              <span className="font-semibold text-[#4E3626]">
                {confirmAction?.order.orderCode}
              </span>{" "}
              sebagai selesai?
            </>
          )
        }
        isLoading={isPending}
        onConfirm={handleExecuteConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
