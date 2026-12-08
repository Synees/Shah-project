"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { DeliveryMethod, ProductCategory } from "@prisma/client";
import { submitCustomerOrder } from "@/app/actions/order";

export interface OrderProductOption {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  boxTypeName: string | null;
}

interface OrderRow {
  key: string;
  productId: string;
  quantity: number;
}

interface OrderFormClientProps {
  products: OrderProductOption[];
  initialProductId?: string;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function OrderFormClient({
  products,
  initialProductId = "",
}: OrderFormClientProps) {
  const validInitial = products.some((p) => p.id === initialProductId)
    ? initialProductId
    : products[0]?.id ?? "";

  const [rows, setRows] = useState<OrderRow[]>([
    { key: "row-1", productId: validInitial, quantity: 1 },
  ]);
  const [eventDate, setEventDate] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(
    DeliveryMethod.AMBIL_SENDIRI
  );
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [customNotes, setCustomNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const productMap = new Map(products.map((p) => [p.id, p]));

  const hasMahar = rows.some(
    (r) => productMap.get(r.productId)?.category === ProductCategory.MAHAR
  );

  const estimatedSubtotal = rows.reduce((sum, r) => {
    const prod = productMap.get(r.productId);
    if (!prod) return sum;
    return sum + prod.price * (Number(r.quantity) || 0);
  }, 0);

  function addRow() {
    if (rows.length >= 10) return;
    setRows((prev) => [
      ...prev,
      {
        key: `row-${Date.now()}-${prev.length + 1}`,
        productId: products[0]?.id ?? "",
        quantity: 1,
      },
    ]);
  }

  function removeRow(key: string) {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.key !== key));
  }

  function updateRow(key: string, patch: Partial<OrderRow>) {
    setRows((prev) =>
      prev.map((r) => (r.key === key ? { ...r, ...patch } : r))
    );
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!eventDate) {
      setError("Tanggal acara wajib dipilih.");
      return;
    }

    if (
      deliveryMethod === DeliveryMethod.DIANTAR &&
      !deliveryAddress.trim()
    ) {
      setError("Alamat pengantaran wajib diisi jika memilih metode Diantar.");
      return;
    }

    startTransition(async () => {
      const res = await submitCustomerOrder({
        items: rows.map((r) => ({
          productId: r.productId,
          quantity: Number(r.quantity),
        })),
        eventDate,
        deliveryMethod,
        deliveryAddress:
          deliveryMethod === DeliveryMethod.DIANTAR
            ? deliveryAddress.trim()
            : null,
        customNotes: customNotes.trim() || null,
      });

      if (res && !res.ok) {
        setError(res.error ?? "Gagal mengajukan pesanan.");
      }
    });
  }

  if (products.length === 0) {
    return (
      <div className="border border-[#B8926A]/35 bg-[#F2EBE1]/45 p-10 text-center rounded-[2px] space-y-2">
        <p className="font-heading text-2xl text-[#4E3626]">
          Katalog Belum Tersedia
        </p>
        <p className="text-sm text-[#6E5A4B] font-sans">
          Saat ini belum ada produk aktif yang dapat dipesan.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <p
          role="alert"
          className="text-xs text-red-700 bg-red-50 border-l-2 border-red-400 p-3.5 font-sans"
        >
          {error}
        </p>
      )}

      {/* Daftar Item Pesanan (1-10 baris) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#B8926A]/30 pb-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
              Pilihan Koleksi ({rows.length}/10)
            </p>
          </div>
          {rows.length < 10 && (
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#4E3626] hover:text-[#2B211A] border border-[#B8926A]/50 hover:border-[#4E3626] px-3 py-1.5 rounded-[2px] font-sans transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Baris
            </button>
          )}
        </div>

        <div className="space-y-3">
          {rows.map((row, idx) => {
            const selectedProd = productMap.get(row.productId);
            return (
              <div
                key={row.key}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end border border-[#B8926A]/35 bg-[#FAF7F2] p-4 rounded-[2px]"
              >
                <div className="sm:col-span-7 space-y-1.5">
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
                    Produk #{idx + 1}
                  </label>
                  <select
                    value={row.productId}
                    onChange={(e) =>
                      updateRow(row.key, { productId: e.target.value })
                    }
                    className="w-full h-10 bg-[#FAF7F2] border border-[#B8926A]/45 rounded-[2px] px-3 text-sm text-[#2B211A] outline-none focus:border-[#4E3626] font-sans cursor-pointer"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.category}
                        {p.boxTypeName ? ` • ${p.boxTypeName}` : ""}) —{" "}
                        {formatRupiah(p.price)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3 space-y-1.5">
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
                    Jumlah (1–20)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={row.quantity}
                    onChange={(e) =>
                      updateRow(row.key, {
                        quantity: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                      })
                    }
                    className="w-full h-10 bg-[#FAF7F2] border border-[#B8926A]/45 rounded-[2px] px-3 text-sm text-[#2B211A] tabular-nums outline-none focus:border-[#4E3626] font-sans"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-3 h-10">
                  <span className="text-xs font-medium text-[#4E3626] tabular-nums sm:hidden">
                    {selectedProd
                      ? formatRupiah(selectedProd.price * row.quantity)
                      : "Rp 0"}
                  </span>
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(row.key)}
                      aria-label={`Hapus baris ${idx + 1}`}
                      className="inline-flex items-center justify-center w-9 h-9 text-red-700 hover:text-red-950 border border-red-200 hover:border-red-400 rounded-[2px] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tanggal Acara */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="space-y-1.5">
          <label
            htmlFor="order-event-date"
            className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans"
          >
            Tanggal Acara Pernikahan <span className="text-red-700">*</span>
          </label>
          <input
            id="order-event-date"
            type="date"
            required
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="w-full h-11 bg-[#FAF7F2] border border-[#B8926A]/45 rounded-[2px] px-3.5 text-sm text-[#2B211A] outline-none focus:border-[#4E3626] font-sans"
          />
          <p className="text-[11px] text-[#7B5841] font-sans">
            {hasMahar
              ? "Karena memuat Mahar, tanggal acara minimal H+20 dari hari ini."
              : "Untuk boks Seserahan, tanggal acara minimal H+15 dari hari ini."}
          </p>
        </div>

        {/* Metode Serah Terima */}
        <div className="space-y-2">
          <span className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
            Metode Serah Terima <span className="text-red-700">*</span>
          </span>
          <div className="grid grid-cols-2 gap-3">
            <label
              className={`flex items-center gap-2.5 p-3 border rounded-[2px] cursor-pointer transition-colors ${
                deliveryMethod === DeliveryMethod.AMBIL_SENDIRI
                  ? "border-[#4E3626] bg-[#F2EBE1]"
                  : "border-[#B8926A]/40 bg-[#FAF7F2]"
              }`}
            >
              <input
                type="radio"
                name="deliveryMethod"
                value={DeliveryMethod.AMBIL_SENDIRI}
                checked={deliveryMethod === DeliveryMethod.AMBIL_SENDIRI}
                onChange={() => setDeliveryMethod(DeliveryMethod.AMBIL_SENDIRI)}
                className="accent-[#4E3626]"
              />
              <span className="text-xs font-medium text-[#2B211A] font-sans">
                Ambil Sendiri
              </span>
            </label>

            <label
              className={`flex items-center gap-2.5 p-3 border rounded-[2px] cursor-pointer transition-colors ${
                deliveryMethod === DeliveryMethod.DIANTAR
                  ? "border-[#4E3626] bg-[#F2EBE1]"
                  : "border-[#B8926A]/40 bg-[#FAF7F2]"
              }`}
            >
              <input
                type="radio"
                name="deliveryMethod"
                value={DeliveryMethod.DIANTAR}
                checked={deliveryMethod === DeliveryMethod.DIANTAR}
                onChange={() => setDeliveryMethod(DeliveryMethod.DIANTAR)}
                className="accent-[#4E3626]"
              />
              <span className="text-xs font-medium text-[#2B211A] font-sans">
                Diantar
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Alamat Pengantaran (Wajib jika DIANTAR) */}
      {deliveryMethod === DeliveryMethod.DIANTAR && (
        <div className="space-y-1.5">
          <label
            htmlFor="delivery-address"
            className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans"
          >
            Alamat Pengantaran Lengkap <span className="text-red-700">*</span>
          </label>
          <textarea
            id="delivery-address"
            rows={3}
            required
            value={deliveryAddress}
            onChange={(e) => setDeliveryAddress(e.target.value)}
            placeholder="Tuliskan alamat lengkap tujuan pengantaran beserta patokan."
            className="w-full bg-[#FAF7F2] border border-[#B8926A]/45 rounded-[2px] p-3 text-sm text-[#2B211A] placeholder:text-[#B8926A]/55 outline-none focus:border-[#4E3626] font-sans"
          />
        </div>
      )}

      {/* Catatan Kustom Opsional */}
      <div className="space-y-1.5">
        <label
          htmlFor="custom-notes"
          className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans"
        >
          Catatan Kustom (Opsional)
        </label>
        <textarea
          id="custom-notes"
          rows={3}
          value={customNotes}
          onChange={(e) => setCustomNotes(e.target.value)}
          placeholder="Tuliskan permintaan palet warna, nama pasangan untuk ukiran mahar, atau detail lainnya."
          className="w-full bg-[#FAF7F2] border border-[#B8926A]/45 rounded-[2px] p-3 text-sm text-[#2B211A] placeholder:text-[#B8926A]/55 outline-none focus:border-[#4E3626] font-sans"
        />
      </div>

      {/* Ringkasan & Submit */}
      <div className="border-t border-[#B8926A]/35 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
            Estimasi Subtotal
          </p>
          <p className="font-heading text-3xl text-[#2B211A] tabular-nums">
            {formatRupiah(estimatedSubtotal)}
          </p>
          <p className="text-[11px] text-[#7B5841] font-sans mt-0.5">
            {deliveryMethod === DeliveryMethod.DIANTAR
              ? "Ongkos kirim akan dikonfirmasi oleh studio saat persetujuan."
              : "Tanpa ongkos kirim (ambil langsung di studio)."}
          </p>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="h-12 px-8 bg-[#4E3626] hover:bg-[#2B211A] disabled:bg-[#B8926A] text-white text-xs uppercase tracking-[0.14em] font-sans rounded-[2px] transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {isPending ? "Mengirim Pengajuan..." : "Ajukan Pemesanan"}
        </button>
      </div>
    </form>
  );
}
