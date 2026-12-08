"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth-guards";
import {
  cancelCustomerOrder,
  createCustomerOrder,
  submitPaymentProof,
  type CreateOrderInput,
} from "@/lib/order-service";

export interface SubmitOrderActionResult {
  ok: boolean;
  error?: string;
}

export async function submitCustomerOrder(
  input: CreateOrderInput
): Promise<SubmitOrderActionResult> {
  const user = await requireAuth();
  const result = await createCustomerOrder(user.id, input);

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidatePath("/pesanan");
  revalidatePath("/admin");
  revalidatePath("/admin/pesanan");
  redirect("/pesanan");
}

export async function uploadPaymentProofAction(
  orderId: string,
  proofUrl: string
): Promise<SubmitOrderActionResult> {
  const user = await requireAuth();
  const result = await submitPaymentProof(user.id, orderId, proofUrl);

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidatePath("/pesanan");
  revalidatePath("/admin");
  revalidatePath("/admin/pesanan");
  return { ok: true };
}

export async function cancelOrderAction(
  orderId: string,
  reason?: string
): Promise<SubmitOrderActionResult> {
  const user = await requireAuth();
  const result = await cancelCustomerOrder(user.id, orderId, reason);

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidatePath("/pesanan");
  revalidatePath("/admin");
  revalidatePath("/admin/pesanan");
  return { ok: true };
}
