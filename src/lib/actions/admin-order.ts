"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth-guards";
import {
  approveCancelRequest,
  approveCustomerOrder,
  completeOrder,
  markOrderRefunded,
  rejectCancelRequest,
  rejectCustomerOrder,
  rejectPaymentProof,
  verifyPaymentProof,
  type OrderMutationResult,
} from "@/lib/order-service";

function revalidateOrderPaths() {
  revalidatePath("/admin");
  revalidatePath("/admin/pesanan");
  revalidatePath("/pesanan");
}

export async function approveOrderAdminAction(
  orderId: string,
  shippingCost: number
): Promise<OrderMutationResult> {
  await requireAdmin();
  const res = await approveCustomerOrder(orderId, shippingCost);
  if (res.ok) revalidateOrderPaths();
  return res;
}

export async function rejectOrderAdminAction(
  orderId: string,
  reason: string
): Promise<OrderMutationResult> {
  await requireAdmin();
  const res = await rejectCustomerOrder(orderId, reason);
  if (res.ok) revalidateOrderPaths();
  return res;
}

export async function verifyPaymentAdminAction(
  orderId: string,
  paymentId: string
): Promise<OrderMutationResult> {
  await requireAdmin();
  const res = await verifyPaymentProof(orderId, paymentId);
  if (res.ok) revalidateOrderPaths();
  return res;
}

export async function rejectPaymentAdminAction(
  orderId: string,
  paymentId: string,
  rejectionNote: string
): Promise<OrderMutationResult> {
  await requireAdmin();
  const res = await rejectPaymentProof(orderId, paymentId, rejectionNote);
  if (res.ok) revalidateOrderPaths();
  return res;
}

export async function completeOrderAdminAction(
  orderId: string
): Promise<OrderMutationResult> {
  await requireAdmin();
  const res = await completeOrder(orderId);
  if (res.ok) revalidateOrderPaths();
  return res;
}

export async function approveCancelAdminAction(
  orderId: string
): Promise<OrderMutationResult> {
  await requireAdmin();
  const res = await approveCancelRequest(orderId);
  if (res.ok) revalidateOrderPaths();
  return res;
}

export async function rejectCancelAdminAction(
  orderId: string,
  reason: string
): Promise<OrderMutationResult> {
  await requireAdmin();
  const res = await rejectCancelRequest(orderId, reason);
  if (res.ok) revalidateOrderPaths();
  return res;
}

export async function markRefundedAdminAction(
  orderId: string,
  refundNote?: string
): Promise<OrderMutationResult> {
  await requireAdmin();
  const res = await markOrderRefunded(orderId, refundNote);
  if (res.ok) revalidateOrderPaths();
  return res;
}
