import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import {
  approveOrderWithQuotaLock,
  getBoxQuotaByDate,
  sweepExpiredOrders,
} from "@/lib/quota";
import {
  formatPureDate,
  getTodayPureDate,
  getWIBDateParts,
  parsePureDate,
  validateEventDate,
} from "@/lib/time";
import {
  CancelledBy,
  DeliveryMethod,
  OrderStatus,
  PaymentVerificationStatus,
  Prisma,
  ProductCategory,
} from "@prisma/client";

export interface OrderItemInput {
  productId: string;
  quantity: number;
}

export interface CreateOrderInput {
  items: OrderItemInput[];
  eventDate: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: string | null;
  customNotes?: string | null;
}

export type CreateOrderResult =
  | {
      ok: true;
      orderId: string;
      orderCode: string;
    }
  | {
      ok: false;
      error: string;
    };

const MAX_ORDER_ROWS = 10;
const MAX_QTY_PER_ROW = 20;
const MAX_BOOKING_MONTHS_AHEAD = 18;
const DATE_FORMAT_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function generateOrderCode(): string {
  const parts = getWIBDateParts(new Date());
  const yyyy = parts.year;
  const mm = String(parts.month).padStart(2, "0");
  const dd = String(parts.day).padStart(2, "0");
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `SHP-${yyyy}${mm}${dd}-${suffix}`;
}

export async function createCustomerOrder(
  userId: string,
  input: CreateOrderInput
): Promise<CreateOrderResult> {
  if (!userId) {
    return { ok: false, error: "Sesi pengguna tidak valid." };
  }

  // 1. Validasi daftar item (1-10 baris, qty 1-20/baris)
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, error: "Pilih minimal satu produk untuk dipesan." };
  }
  if (input.items.length > MAX_ORDER_ROWS) {
    return {
      ok: false,
      error: `Maksimal ${MAX_ORDER_ROWS} baris produk dalam satu pengajuan pesanan.`,
    };
  }

  const aggregatedByProduct = new Map<string, number>();
  for (const row of input.items) {
    const productId = (row.productId ?? "").trim();
    const qty = Number(row.quantity);
    if (!productId) {
      return { ok: false, error: "Setiap baris pesanan wajib memilih produk." };
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_ROW) {
      return {
        ok: false,
        error: `Jumlah per baris harus bilangan bulat antara 1 sampai ${MAX_QTY_PER_ROW}.`,
      };
    }
    aggregatedByProduct.set(
      productId,
      (aggregatedByProduct.get(productId) ?? 0) + qty
    );
  }

  // 2. Validasi tanggal acara (YYYY-MM-DD, WIB)
  const dateStr = (input.eventDate ?? "").trim();
  if (!DATE_FORMAT_REGEX.test(dateStr)) {
    return { ok: false, error: "Format tanggal acara tidak valid." };
  }

  const parsedEventDate = parsePureDate(dateStr);
  if (
    Number.isNaN(parsedEventDate.getTime()) ||
    formatPureDate(parsedEventDate) !== dateStr
  ) {
    return { ok: false, error: "Tanggal acara tidak valid." };
  }

  const todayWIB = getTodayPureDate();
  const maxDate = new Date(
    Date.UTC(
      todayWIB.getUTCFullYear(),
      todayWIB.getUTCMonth() + MAX_BOOKING_MONTHS_AHEAD,
      todayWIB.getUTCDate(),
      0,
      0,
      0,
      0
    )
  );
  if (parsedEventDate.getTime() > maxDate.getTime()) {
    return {
      ok: false,
      error: `Tanggal acara maksimal ${MAX_BOOKING_MONTHS_AHEAD} bulan dari hari ini.`,
    };
  }

  // 3. Validasi metode serah terima & alamat
  if (
    input.deliveryMethod !== DeliveryMethod.AMBIL_SENDIRI &&
    input.deliveryMethod !== DeliveryMethod.DIANTAR
  ) {
    return { ok: false, error: "Metode serah terima tidak valid." };
  }

  const deliveryAddress = (input.deliveryAddress ?? "").trim();
  if (input.deliveryMethod === DeliveryMethod.DIANTAR && !deliveryAddress) {
    return {
      ok: false,
      error: "Alamat pengantaran wajib diisi jika memilih metode Diantar.",
    };
  }

  const customNotes = (input.customNotes ?? "").trim() || null;

  // 4. Ambil data produk aktif langsung dari database
  const uniqueProductIds = Array.from(aggregatedByProduct.keys());
  const dbProducts = await prisma.product.findMany({
    where: {
      id: { in: uniqueProductIds },
      isActive: true,
    },
  });

  if (dbProducts.length !== uniqueProductIds.length) {
    return {
      ok: false,
      error: "Sebagian produk yang dipilih tidak ditemukan atau sedang nonaktif.",
    };
  }

  const productMap = new Map(dbProducts.map((p) => [p.id, p]));

  // 5. Validasi waktu layanan WIB (min H+20 jika ada MAHAR, atau H+15 jika hanya SESERAHAN)
  const hasMahar = dbProducts.some((p) => p.category === ProductCategory.MAHAR);
  const dateValidation = validateEventDate(dateStr, hasMahar);
  if (!dateValidation.isValid) {
    return {
      ok: false,
      error: dateValidation.message ?? "Tanggal acara belum memenuhi batas waktu layanan.",
    };
  }

  // 6. Agregasi qty per boxTypeId untuk SESERAHAN & cek kuota via quota.ts (tanpa memotong kuota)
  const neededByBoxType = new Map<string, number>();
  let subtotal = 0;

  const orderItemsData: Array<{
    productId: string;
    boxTypeId: string | null;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }> = [];

  for (const [productId, quantity] of aggregatedByProduct.entries()) {
    const product = productMap.get(productId)!;
    const itemSubtotal = product.price * quantity;
    subtotal += itemSubtotal;

    const boxTypeId =
      product.category === ProductCategory.SESERAHAN ? product.boxTypeId : null;

    if (product.category === ProductCategory.SESERAHAN && boxTypeId) {
      neededByBoxType.set(
        boxTypeId,
        (neededByBoxType.get(boxTypeId) ?? 0) + quantity
      );
    }

    orderItemsData.push({
      productId,
      boxTypeId,
      quantity,
      unitPrice: product.price,
      subtotal: itemSubtotal,
    });
  }

  if (neededByBoxType.size > 0) {
    const quotaReport = await getBoxQuotaByDate(dateStr);
    const quotaMap = new Map(quotaReport.boxes.map((b) => [b.boxTypeId, b]));

    for (const [boxTypeId, neededQty] of neededByBoxType.entries()) {
      const boxInfo = quotaMap.get(boxTypeId);
      if (!boxInfo) {
        return {
          ok: false,
          error: "Tipe boks untuk produk yang dipilih tidak ditemukan.",
        };
      }
      if (neededQty > boxInfo.remainingQuota) {
        return {
          ok: false,
          error: `Kuota boks "${boxInfo.name}" pada tanggal ${dateStr} tersisa ${boxInfo.remainingQuota} unit (dibutuhkan ${neededQty} unit).`,
        };
      }
    }
  }

  // 7. Simpan Order + OrderItem dengan retry jika orderCode bertabrakan
  const MAX_RETRIES = 5;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    const orderCode = generateOrderCode();
    try {
      const created = await prisma.$transaction(async (tx) => {
        return tx.order.create({
          data: {
            orderCode,
            userId,
            eventDate: parsedEventDate,
            deliveryMethod: input.deliveryMethod,
            deliveryAddress:
              input.deliveryMethod === DeliveryMethod.DIANTAR
                ? deliveryAddress
                : null,
            customNotes,
            subtotal,
            shippingCost: 0,
            totalAmount: subtotal,
            status: OrderStatus.MENUNGGU_KONFIRMASI,
            items: {
              create: orderItemsData,
            },
          },
          select: {
            id: true,
            orderCode: true,
          },
        });
      });

      return {
        ok: true,
        orderId: created.id,
        orderCode: created.orderCode,
      };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002" &&
        attempt < MAX_RETRIES - 1
      ) {
        continue;
      }
      console.error("[createCustomerOrder]", err);
      return {
        ok: false,
        error: "Gagal menyimpan pengajuan pesanan. Silakan coba lagi.",
      };
    }
  }

  return {
    ok: false,
    error: "Gagal menghasilkan kode pesanan unik. Silakan coba lagi.",
  };
}

export type OrderMutationResult =
  | { ok: true }
  | { ok: false; error: string };

function isProjectBlobUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".public.blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

export async function submitPaymentProof(
  userId: string,
  orderId: string,
  proofUrl: string
): Promise<OrderMutationResult> {
  if (!userId || !orderId) {
    return { ok: false, error: "Parameter pesanan tidak valid." };
  }

  const cleanUrl = (proofUrl ?? "").trim();
  if (!isProjectBlobUrl(cleanUrl)) {
    return {
      ok: false,
      error: "URL bukti pembayaran tidak valid atau bukan dari penyimpanan studio.",
    };
  }

  await sweepExpiredOrders();

  const existingProof = await prisma.payment.findFirst({
    where: { proofUrl: cleanUrl },
    select: { id: true },
  });
  if (existingProof) {
    return {
      ok: false,
      error: "Bukti pembayaran ini sudah pernah digunakan.",
    };
  }

  const now = new Date();
  try {
    const txResult = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: {
          id: orderId,
          userId,
          status: OrderStatus.MENUNGGU_PEMBAYARAN,
          paymentDeadline: { gt: now },
        },
        data: {
          status: OrderStatus.MENUNGGU_VERIFIKASI_PEMBAYARAN,
        },
      });

      if (updated.count !== 1) {
        return {
          ok: false as const,
          error:
            "Pesanan tidak dalam status menunggu pembayaran atau batas waktu telah berakhir.",
        };
      }

      const orderForAmount = await tx.order.findFirst({
        where: { id: orderId, userId },
        select: { totalAmount: true },
      });

      await tx.payment.create({
        data: {
          orderId,
          amount: orderForAmount?.totalAmount ?? 0,
          proofUrl: cleanUrl,
          status: PaymentVerificationStatus.MENUNGGU_VERIFIKASI,
        },
      });

      return { ok: true as const };
    });

    return txResult;
  } catch (err) {
    console.error("[submitPaymentProof]", err);
    return {
      ok: false,
      error: "Gagal menyimpan bukti pembayaran. Silakan coba lagi.",
    };
  }
}

export async function cancelCustomerOrder(
  userId: string,
  orderId: string,
  reason?: string
): Promise<OrderMutationResult> {
  if (!userId || !orderId) {
    return { ok: false, error: "Parameter pesanan tidak valid." };
  }

  await sweepExpiredOrders();

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    select: {
      id: true,
      status: true,
      cancelRequestedAt: true,
    },
  });

  if (!order) {
    return { ok: false, error: "Pesanan tidak ditemukan." };
  }

  const cancellableBeforeProcess: OrderStatus[] = [
    OrderStatus.MENUNGGU_KONFIRMASI,
    OrderStatus.MENUNGGU_PEMBAYARAN,
    OrderStatus.MENUNGGU_VERIFIKASI_PEMBAYARAN,
  ];

  if (cancellableBeforeProcess.includes(order.status)) {
    await prisma.order.updateMany({
      where: {
        id: order.id,
        userId,
        status: { in: cancellableBeforeProcess },
      },
      data: {
        status: OrderStatus.DIBATALKAN,
        cancelledAt: new Date(),
        cancelledBy: CancelledBy.CUSTOMER,
      },
    });
    return { ok: true };
  }

  if (order.status === OrderStatus.DIPROSES) {
    if (order.cancelRequestedAt) {
      return {
        ok: false,
        error: "Permintaan pembatalan untuk pesanan ini sudah pernah diajukan.",
      };
    }

    await prisma.order.updateMany({
      where: {
        id: order.id,
        userId,
        status: OrderStatus.DIPROSES,
        cancelRequestedAt: null,
      },
      data: {
        cancelRequestedAt: new Date(),
        cancelRequestReason: reason?.trim() || null,
      },
    });
    return { ok: true };
  }

  return {
    ok: false,
    error: "Pesanan pada status ini tidak dapat dibatalkan.",
  };
}

export async function approveCustomerOrder(
  orderId: string,
  shippingCost = 0
): Promise<OrderMutationResult> {
  if (!orderId) {
    return { ok: false, error: "ID pesanan tidak valid." };
  }

  try {
    await approveOrderWithQuotaLock({
      orderId,
      shippingCost: Math.max(0, Math.floor(Number(shippingCost) || 0)),
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: (err as Error).message || "Gagal menyetujui pesanan.",
    };
  }
}

export async function rejectCustomerOrder(
  orderId: string,
  reason: string
): Promise<OrderMutationResult> {
  const cleanReason = (reason ?? "").trim();
  if (!orderId) {
    return { ok: false, error: "ID pesanan tidak valid." };
  }
  if (!cleanReason) {
    return { ok: false, error: "Alasan penolakan wajib diisi." };
  }

  const updated = await prisma.order.updateMany({
    where: {
      id: orderId,
      status: OrderStatus.MENUNGGU_KONFIRMASI,
    },
    data: {
      status: OrderStatus.DITOLAK,
      rejectionReason: cleanReason,
    },
  });

  if (updated.count !== 1) {
    return {
      ok: false,
      error: "Pesanan tidak ditemukan atau bukan dalam status menunggu konfirmasi.",
    };
  }

  return { ok: true };
}

export async function verifyPaymentProof(
  orderId: string,
  paymentId: string
): Promise<OrderMutationResult> {
  if (!orderId || !paymentId) {
    return { ok: false, error: "Parameter verifikasi tidak valid." };
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const paymentUpdated = await tx.payment.updateMany({
        where: {
          id: paymentId,
          orderId,
          status: PaymentVerificationStatus.MENUNGGU_VERIFIKASI,
        },
        data: {
          status: PaymentVerificationStatus.TERVERIFIKASI,
          verifiedAt: new Date(),
        },
      });

      if (paymentUpdated.count !== 1) {
        return {
          ok: false as const,
          error: "Bukti pembayaran tidak ditemukan atau sudah diverifikasi.",
        };
      }

      const orderUpdated = await tx.order.updateMany({
        where: {
          id: orderId,
          status: OrderStatus.MENUNGGU_VERIFIKASI_PEMBAYARAN,
        },
        data: {
          status: OrderStatus.DIPROSES,
        },
      });

      if (orderUpdated.count !== 1) {
        throw new Error("Status pesanan tidak sesuai untuk verifikasi pembayaran.");
      }

      return { ok: true as const };
    });
  } catch (err) {
    return {
      ok: false,
      error: (err as Error).message || "Gagal memverifikasi pembayaran.",
    };
  }
}

export async function rejectPaymentProof(
  orderId: string,
  paymentId: string,
  rejectionNote: string
): Promise<OrderMutationResult> {
  const cleanNote = (rejectionNote ?? "").trim();
  if (!orderId || !paymentId) {
    return { ok: false, error: "Parameter penolakan tidak valid." };
  }
  if (!cleanNote) {
    return { ok: false, error: "Catatan penolakan bukti pembayaran wajib diisi." };
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const paymentUpdated = await tx.payment.updateMany({
        where: {
          id: paymentId,
          orderId,
          status: PaymentVerificationStatus.MENUNGGU_VERIFIKASI,
        },
        data: {
          status: PaymentVerificationStatus.DITOLAK,
          rejectionNote: cleanNote,
        },
      });

      if (paymentUpdated.count !== 1) {
        return {
          ok: false as const,
          error: "Bukti pembayaran tidak ditemukan atau sudah diproses.",
        };
      }

      const orderUpdated = await tx.order.updateMany({
        where: {
          id: orderId,
          status: OrderStatus.MENUNGGU_VERIFIKASI_PEMBAYARAN,
        },
        data: {
          status: OrderStatus.MENUNGGU_PEMBAYARAN,
        },
      });

      if (orderUpdated.count !== 1) {
        throw new Error("Status pesanan tidak sesuai untuk penolakan bukti.");
      }

      return { ok: true as const };
    });
  } catch (err) {
    return {
      ok: false,
      error: (err as Error).message || "Gagal menolak bukti pembayaran.",
    };
  }
}

export async function completeOrder(
  orderId: string
): Promise<OrderMutationResult> {
  if (!orderId) {
    return { ok: false, error: "ID pesanan tidak valid." };
  }

  const existing = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      status: true,
      cancelRequestedAt: true,
      cancelRequestRejectedAt: true,
    },
  });

  if (!existing || existing.status !== OrderStatus.DIPROSES) {
    return {
      ok: false,
      error: "Pesanan tidak ditemukan atau tidak sedang dalam proses.",
    };
  }

  if (existing.cancelRequestedAt && !existing.cancelRequestRejectedAt) {
    return {
      ok: false,
      error:
        "Pesanan memiliki permintaan pembatalan yang belum diputuskan. Setujui atau tolak permintaan pembatalan terlebih dahulu.",
    };
  }

  const updated = await prisma.order.updateMany({
    where: {
      id: orderId,
      status: OrderStatus.DIPROSES,
      OR: [
        { cancelRequestedAt: null },
        { cancelRequestRejectedAt: { not: null } },
      ],
    },
    data: {
      status: OrderStatus.SELESAI,
      completedAt: new Date(),
    },
  });

  if (updated.count !== 1) {
    return {
      ok: false,
      error: "Pesanan gagal ditandai selesai. Muat ulang halaman dan coba lagi.",
    };
  }

  return { ok: true };
}

export async function approveCancelRequest(
  orderId: string
): Promise<OrderMutationResult> {
  if (!orderId) {
    return { ok: false, error: "ID pesanan tidak valid." };
  }

  const updated = await prisma.order.updateMany({
    where: {
      id: orderId,
      status: OrderStatus.DIPROSES,
      cancelRequestedAt: { not: null },
      cancelRequestRejectedAt: null,
    },
    data: {
      status: OrderStatus.DIBATALKAN,
      cancelledAt: new Date(),
      cancelledBy: CancelledBy.ADMIN,
    },
  });

  if (updated.count !== 1) {
    return {
      ok: false,
      error: "Permintaan pembatalan tidak ditemukan atau sudah diproses.",
    };
  }

  return { ok: true };
}

export async function rejectCancelRequest(
  orderId: string,
  reason: string
): Promise<OrderMutationResult> {
  if (!orderId) {
    return { ok: false, error: "ID pesanan tidak valid." };
  }

  const cleanReason = (reason ?? "").trim();
  if (cleanReason.length < 5 || cleanReason.length > 500) {
    return {
      ok: false,
      error: "Alasan penolakan wajib diisi (5–500 karakter).",
    };
  }

  const updated = await prisma.order.updateMany({
    where: {
      id: orderId,
      status: OrderStatus.DIPROSES,
      cancelRequestedAt: { not: null },
      cancelRequestRejectedAt: null,
    },
    data: {
      cancelRequestRejectedAt: new Date(),
      cancelRequestRejectionNote: cleanReason,
    },
  });

  if (updated.count !== 1) {
    return {
      ok: false,
      error: "Permintaan pembatalan tidak ditemukan atau sudah diproses.",
    };
  }

  return { ok: true };
}

export async function markOrderRefunded(
  orderId: string,
  refundNote?: string
): Promise<OrderMutationResult> {
  if (!orderId) {
    return { ok: false, error: "ID pesanan tidak valid." };
  }

  const cleanNote = (refundNote ?? "").trim() || null;
  const updated = await prisma.order.updateMany({
    where: {
      id: orderId,
      status: OrderStatus.DIBATALKAN,
      refundedAt: null,
    },
    data: {
      refundedAt: new Date(),
      refundNote: cleanNote,
    },
  });

  if (updated.count !== 1) {
    return {
      ok: false,
      error: "Pesanan tidak ditemukan, bukan status dibatalkan, atau sudah ditandai refund.",
    };
  }

  return { ok: true };
}
