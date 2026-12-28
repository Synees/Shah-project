"use client";

import { useState, useTransition, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ProductCategory } from "@prisma/client";
import { compressImage } from "@/lib/compress-image";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import {
  createProduct,
  updateProduct,
  toggleProductActive,
  toggleProductFeatured,
  deleteProduct,
  type ProductInputData,
} from "@/lib/actions/product";

export interface BoxTypeOption {
  id: string;
  name: string;
  totalQuota: number;
}

export interface ProductItem {
  id: string;
  name: string;
  category: ProductCategory;
  boxTypeId: string | null;
  boxType: {
    id: string;
    name: string;
  } | null;
  price: number;
  description: string;
  imageUrl: string;
  isActive: boolean;
  isFeatured: boolean;
}

interface ProductClientProps {
  initialProducts: ProductItem[];
  boxTypes: BoxTypeOption[];
}

function formatRupiah(amount: number): string {
  if (isNaN(amount)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ProductClient({
  initialProducts,
  boxTypes,
}: ProductClientProps) {
  const router = useRouter();
  const [products, setProducts] = useState<ProductItem[]>(initialProducts);
  const [prevInitial, setPrevInitial] = useState<ProductItem[]>(initialProducts);

  // Sync state if initialProducts prop changes from server
  if (prevInitial !== initialProducts) {
    setPrevInitial(initialProducts);
    setProducts(initialProducts);
  }

  const [selectedCategory, setSelectedCategory] = useState<"SEMUA" | ProductCategory>("SEMUA");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductItem | null>(null);

  // Controlled form states
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState<ProductCategory>(ProductCategory.MAHAR);
  const [formBoxTypeId, setFormBoxTypeId] = useState<string>("");
  const [formPriceStr, setFormPriceStr] = useState<string>("");
  const [formDescription, setFormDescription] = useState("");
  const [formImageUrl, setFormImageUrl] = useState<string>("");
  const [formIsActive, setFormIsActive] = useState<boolean>(true);
  const [formIsFeatured, setFormIsFeatured] = useState<boolean>(false);

  // Upload & feedback states
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const fileInputRef = useRef<HTMLInputElement>(null);
  // Ref untuk scroll ke pesan error di dalam modal saat validasi gagal
  const modalErrorRef = useRef<HTMLParagraphElement>(null);

  // Filter products by selected category
  const filteredProducts = products.filter((p) => {
    if (selectedCategory === "SEMUA") return true;
    return p.category === selectedCategory;
  });

  function openCreateModal() {
    setEditingProduct(null);
    setFormName("");
    setFormCategory(ProductCategory.MAHAR);
    setFormBoxTypeId("");
    setFormPriceStr("");
    setFormDescription("");
    setFormImageUrl("");
    setFormIsActive(true);
    setFormIsFeatured(false);
    setError(null);
    setSuccessMessage(null);
    setUploadStatus("");
    setIsModalOpen(true);
  }

  function openEditModal(prod: ProductItem) {
    setEditingProduct(prod);
    setFormName(prod.name);
    setFormCategory(prod.category);
    setFormBoxTypeId(prod.boxTypeId ?? "");
    setFormPriceStr(prod.price > 0 ? String(prod.price) : "");
    setFormDescription(prod.description);
    setFormImageUrl(prod.imageUrl);
    setFormIsActive(prod.isActive);
    setFormIsFeatured(prod.isFeatured);
    setError(null);
    setSuccessMessage(null);
    setUploadStatus("");
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingProduct(null);
    setError(null);
    setUploadStatus("");
  }

  async function handleImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsUploading(true);

    try {
      setUploadStatus("Mengompresi ke WebP...");
      const compressedFile = await compressImage(file, {
        maxSizeMB: 0.25,
        maxWidthOrHeight: 1280,
        fileType: "image/webp",
      });

      setUploadStatus("Mengunggah foto...");

      // Server upload: kirim FormData ke /api/upload (put() Vercel Blob server-side)
      const fd = new FormData();
      fd.append("file", compressedFile);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });

      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        throw new Error(json.error ?? `Upload gagal (HTTP ${res.status})`);
      }

      const json = (await res.json()) as { url: string };
      if (!json.url) throw new Error("Respons upload tidak mengandung URL.");

      setFormImageUrl(json.url);
      setUploadStatus("");
    } catch (err) {
      console.error("[handleImageUpload]", err);
      setError((err as Error).message || "Gagal mengunggah foto. Anda juga dapat menempelkan URL gambar langsung.");
      setUploadStatus("");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const trimmedName = formName.trim();
    const trimmedDesc = formDescription.trim();
    const cleanImageUrl = formImageUrl.trim();
    const numericPrice = Number(formPriceStr);

    // Helper: scroll ke pesan error di dalam modal agar user langsung tahu
    const showError = (msg: string) => {
      setError(msg);
      // Scroll ke atas modal setelah React re-render (setTimeout 0 = microtask flush)
      setTimeout(() => {
        modalErrorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 50);
    };

    if (!trimmedName) {
      showError("Nama produk wajib diisi.");
      return;
    }
    if (isNaN(numericPrice) || numericPrice < 0 || formPriceStr.trim() === "") {
      showError("Harga produk harus diisi berupa angka positif.");
      return;
    }
    if (formCategory === ProductCategory.SESERAHAN && !formBoxTypeId) {
      showError("Produk seserahan wajib ditautkan ke salah satu tipe boks.");
      return;
    }
    if (!cleanImageUrl) {
      showError(
        "Foto produk wajib diisi. Unggah file foto atau tempel URL gambar (https://...) di kolom di bawah."
      );
      return;
    }
    if (!trimmedDesc) {
      showError("Deskripsi produk wajib diisi.");
      return;
    }

    const payload: ProductInputData = {
      name: trimmedName,
      category: formCategory,
      boxTypeId: formCategory === ProductCategory.MAHAR ? null : formBoxTypeId,
      price: Math.floor(numericPrice),
      description: trimmedDesc,
      imageUrl: cleanImageUrl,
      isActive: formIsActive,
      isFeatured: formIsActive ? formIsFeatured : false,
    };

    startTransition(async () => {
      const res = editingProduct
        ? await updateProduct(editingProduct.id, payload)
        : await createProduct(payload);

      if (res.success) {
        // Update tabel seketika tanpa perlu refresh halaman
        if (res.data) {
          const savedProduct = res.data;
          setProducts((prev) => {
            const exists = prev.some((p) => p.id === savedProduct.id);
            if (exists) {
              return prev.map((p) => (p.id === savedProduct.id ? savedProduct : p));
            } else {
              return [savedProduct, ...prev];
            }
          });
        }

        setSuccessMessage(
          editingProduct
            ? `Katalog "${trimmedName}" berhasil diperbarui.`
            : `Katalog "${trimmedName}" berhasil ditambahkan ke katalog.`
        );
        closeModal();
        router.refresh();
      } else {
        setError(res.error ?? "Terjadi kesalahan saat menyimpan produk.");
      }
    });
  }

  function handleToggleActive(prod: ProductItem) {
    setError(null);
    const nextIsActive = !prod.isActive;
    // Optimistic immediate update (ikut reset isFeatured bila dinonaktifkan)
    setProducts((prev) =>
      prev.map((p) =>
        p.id === prod.id
          ? {
              ...p,
              isActive: nextIsActive,
              isFeatured: nextIsActive ? p.isFeatured : false,
            }
          : p
      )
    );

    startTransition(async () => {
      const res = await toggleProductActive(prod.id);
      if (res.success) {
        if (res.data) {
          setProducts((prev) =>
            prev.map((p) => (p.id === prod.id ? res.data! : p))
          );
        }
        setSuccessMessage(
          `Status "${prod.name}" berhasil diubah menjadi ${nextIsActive ? "Aktif" : "Nonaktif"}.`
        );
        router.refresh();
      } else {
        // Rollback on error
        setProducts((prev) =>
          prev.map((p) => (p.id === prod.id ? prod : p))
        );
        setError(res.error ?? "Gagal mengubah status aktif produk.");
      }
    });
  }

  function handleToggleFeatured(prod: ProductItem) {
    setError(null);
    setSuccessMessage(null);

    startTransition(async () => {
      const res = await toggleProductFeatured(prod.id);
      if (res.success && res.data) {
        const saved = res.data;
        setProducts((prev) =>
          prev.map((p) => (p.id === saved.id ? saved : p))
        );
        setSuccessMessage(
          saved.isFeatured
            ? `"${saved.name}" kini ditampilkan di hero beranda.`
            : `"${saved.name}" dihapus dari hero beranda.`
        );
        router.refresh();
      } else {
        setError(res.error ?? "Gagal mengubah status unggulan beranda.");
      }
    });
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;

    setError(null);
    startTransition(async () => {
      const res = await deleteProduct(target.id);
      if (res.success) {
        // Hapus seketika dari tabel tanpa perlu refresh
        setProducts((prev) => prev.filter((p) => p.id !== target.id));
        setSuccessMessage(`Katalog "${target.name}" berhasil dihapus.`);
        setDeleteTarget(null);
        router.refresh();
      } else {
        setError(res.error ?? "Gagal menghapus produk.");
        setDeleteTarget(null);
      }
    });
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#B8926A]/30 pb-6">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl text-[#4E3626] tracking-wide">
            Katalog Produk
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center self-start sm:self-auto h-11 px-5 bg-[#4E3626] hover:bg-[#2B211A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer"
        >
          + Tambah Katalog Baru
        </button>
      </div>

      {/* Global Alerts */}
      {successMessage && (
        <div className="page-enter p-4 bg-[#F2EBE1] border-l-2 border-[#7B5841] text-xs text-[#2B211A] font-sans flex items-center justify-between">
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-[#6E5A4B] hover:text-[#2B211A] ml-4 text-sm cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {error && !isModalOpen && (
        <div className="page-enter p-4 bg-red-50 border-l-2 border-red-500 text-xs text-red-800 font-sans flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-red-600 hover:text-red-900 ml-4 text-sm cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 border-b border-[#B8926A]/25 pb-3 overflow-x-auto">
        <span className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans mr-2 whitespace-nowrap">
          Kategori:
        </span>
        {(["SEMUA", ProductCategory.MAHAR, ProductCategory.SESERAHAN] as const).map(
          (cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? "bg-[#4E3626] text-white font-medium"
                    : "text-[#7B5841] hover:text-[#2B211A] hover:bg-[#B8926A]/15"
                }`}
              >
                {cat === "SEMUA" ? "Semua Koleksi" : cat}
              </button>
            );
          }
        )}
      </div>

      {/* MODAL / DRAWER FORM EDIT & TAMBAH */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/40 backdrop-blur-[2px]">
          <div className="page-enter w-full max-w-2xl bg-[#FAF7F2] border border-[#B8926A]/40 rounded-2xl shadow-[var(--shadow-soft)] max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#B8926A]/30 bg-[#F2EBE1]/70">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#8A6A3F] font-sans">
                  {editingProduct ? "Penyuntingan Katalog" : "Pendaftaran Katalog"}
                </p>
                <h2 className="font-heading text-2xl text-[#4E3626]">
                  {editingProduct ? `Sunting: ${editingProduct.name}` : "Tambah Katalog ke Katalog"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="text-xs uppercase tracking-wider text-[#7B5841] hover:text-[#2B211A] font-sans px-2 py-1 rounded-xl border border-transparent hover:border-[#B8926A]/40 cursor-pointer"
              >
                Tutup [x]
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
              {error && (
                <p
                  ref={modalErrorRef}
                  role="alert"
                  className="text-xs text-red-700 bg-red-50 border-l-2 border-red-500 p-3 font-sans"
                >
                  ⚠ {error}
                </p>
              )}

              {/* Kategori Radio */}
              <div className="space-y-2">
                <label className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
                  Kategori Katalog <span className="text-red-700">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className={`flex items-start gap-3 p-3 border rounded-xl cursor-pointer transition-colors ${
                      formCategory === ProductCategory.MAHAR
                        ? "border-[#4E3626] bg-[#F2EBE1]"
                        : "border-[#B8926A]/35 bg-transparent hover:bg-[#F2EBE1]/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="category"
                      value={ProductCategory.MAHAR}
                      checked={formCategory === ProductCategory.MAHAR}
                      onChange={() => {
                        setFormCategory(ProductCategory.MAHAR);
                        setFormBoxTypeId("");
                      }}
                      className="mt-0.5 accent-[#4E3626]"
                    />
                    <div>
                      <p className="text-xs font-semibold text-[#2B211A]">Mahar Pernikahan</p>
                      <p className="text-[11px] text-[#7B5841] mt-0.5">
                        Katalog pesanan murni, tidak memerlukan sewa boks fisik studio.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-3 p-3 border rounded-xl cursor-pointer transition-colors ${
                      formCategory === ProductCategory.SESERAHAN
                        ? "border-[#4E3626] bg-[#F2EBE1]"
                        : "border-[#B8926A]/35 bg-transparent hover:bg-[#F2EBE1]/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="category"
                      value={ProductCategory.SESERAHAN}
                      checked={formCategory === ProductCategory.SESERAHAN}
                      onChange={() => setFormCategory(ProductCategory.SESERAHAN)}
                      className="mt-0.5 accent-[#4E3626]"
                    />
                    <div>
                      <p className="text-xs font-semibold text-[#2B211A]">Hias Seserahan</p>
                      <p className="text-[11px] text-[#7B5841] mt-0.5">
                        Wajib memilih tipe boks dan terikat total boks tanggal acara.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Nama & Harga */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Nama */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="name"
                    className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans"
                  >
                    Nama Koleksi / Katalog <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Contoh: Kaelen Terrarium Frame Mahar"
                    className="w-full bg-[#FAF7F2] border border-[#B8926A]/45 rounded-xl px-3.5 py-2.5 text-sm text-[#2B211A] placeholder:text-[#8A6A3F]/50 outline-none focus:border-[#4E3626] font-sans transition-colors"
                  />
                </div>

                {/* Harga Input */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="price"
                    className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans"
                  >
                    Harga Satuan (IDR) <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="price"
                    type="number"
                    min="0"
                    step="1000"
                    required
                    value={formPriceStr}
                    onChange={(e) => setFormPriceStr(e.target.value)}
                    placeholder="Contoh: 350000"
                    className="w-full bg-[#FAF7F2] border border-[#B8926A]/45 rounded-xl px-3.5 py-2.5 text-sm text-[#2B211A] tabular-nums outline-none focus:border-[#4E3626] font-sans transition-colors"
                  />
                  <p className="text-xs text-[#7B5841] font-sans tabular-nums">
                    Pratinjau: <span className="font-medium text-[#2B211A]">{formatRupiah(Number(formPriceStr) || 0)}</span>
                  </p>
                </div>
              </div>

              {/* Tipe Boks */}
              <div className="space-y-1.5">
                <label
                  htmlFor="boxTypeId"
                  className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans"
                >
                  Tipe Boks Seserahan{" "}
                  {formCategory === ProductCategory.SESERAHAN ? (
                    <span className="text-red-700">* (Wajib)</span>
                  ) : (
                    <span className="text-[#8A6A3F]">(Dinonaktifkan untuk Mahar)</span>
                  )}
                </label>
                <select
                  id="boxTypeId"
                  disabled={formCategory === ProductCategory.MAHAR}
                  value={formCategory === ProductCategory.MAHAR ? "" : formBoxTypeId}
                  onChange={(e) => setFormBoxTypeId(e.target.value)}
                  className={`w-full bg-[#FAF7F2] border border-[#B8926A]/45 rounded-xl px-3.5 py-2.5 text-sm text-[#2B211A] outline-none focus:border-[#4E3626] font-sans transition-colors ${
                    formCategory === ProductCategory.MAHAR
                      ? "opacity-50 cursor-not-allowed bg-[#FAF7F2]/60"
                      : "cursor-pointer"
                  }`}
                >
                  <option value="">
                    {formCategory === ProductCategory.MAHAR
                      ? "— Tanpa Tipe Boks (Khusus Mahar) —"
                      : "— Pilih Tipe Boks Fisik —"}
                  </option>
                  {boxTypes.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} (Kapasitas: {b.totalQuota} unit/hari)
                    </option>
                  ))}
                </select>
              </div>

              {/* Foto Produk: Upload File & URL Input */}
              <div className="space-y-3 border-t border-[#B8926A]/25 pt-4">
                <label className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
                  Foto Katalog <span className="text-red-700">*</span>
                </label>

                <div className="flex flex-col sm:flex-row items-start gap-4">
                  {/* Thumbnail Preview */}
                  <div className="w-24 h-24 border border-[#B8926A]/40 bg-[#FAF7F2] relative overflow-hidden rounded-xl flex items-center justify-center flex-shrink-0">
                    {formImageUrl ? (
                      <Image
                        src={formImageUrl}
                        alt="Preview Foto"
                        fill
                        className="object-cover"
                        sizes="96px"
                        unoptimized={formImageUrl.startsWith("data:")}
                      />
                    ) : (
                      <span className="text-[10px] text-[#8A6A3F] text-center px-2">
                        Foto Kosong
                      </span>
                    )}
                  </div>

                  {/* Upload Actions & Direct URL */}
                  <div className="space-y-2.5 flex-1 w-full">
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageFileChange}
                      className="hidden"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isUploading}
                        onClick={() => fileInputRef.current?.click()}
                        className="h-9 px-3.5 bg-[#FAF7F2] border border-[#B8926A]/50 hover:border-[#4E3626] text-[11px] uppercase tracking-[0.12em] text-[#4E3626] font-sans rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        {isUploading
                          ? uploadStatus || "Memproses..."
                          : formImageUrl
                          ? "Ganti File Foto"
                          : "Unggah File Foto (WebP)"}
                      </button>

                      {formImageUrl && (
                        <button
                          type="button"
                          onClick={() => setFormImageUrl("")}
                          className="text-xs text-red-700 hover:text-red-950 underline underline-offset-4 font-sans cursor-pointer"
                        >
                          Hapus Foto
                        </button>
                      )}
                    </div>

                    <div className="space-y-1">
                      {/* type="text" bukan "url" — hindari native browser URL validation yang bisa silent-block submit */}
                      <input
                        type="text"
                        value={formImageUrl}
                        onChange={(e) => setFormImageUrl(e.target.value)}
                        placeholder="Atau tempel URL gambar langsung (https://...)"
                        className="w-full bg-[#FAF7F2] border border-[#B8926A]/40 rounded-full px-3 py-1.5 text-xs text-[#2B211A] placeholder:text-[#8A6A3F]/50 outline-none focus:border-[#4E3626] font-sans transition-colors"
                      />
                      <p className="text-[10px] text-[#7B5841]">
                        File foto otomatis dikompresi ke format WebP (maks 0.25 MB) sebelum diunggah ke cloud storage.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Deskripsi */}
              <div className="space-y-1.5">
                <label
                  htmlFor="description"
                  className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans"
                >
                  Deskripsi Naratif Katalog <span className="text-red-700">*</span>
                </label>
                <textarea
                  id="description"
                  rows={3}
                  required
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Deskripsikan material bunga artificial, palet warna, hiasan akrilik, dan dimensi fisik katalog."
                  className="w-full bg-[#FAF7F2] border border-[#B8926A]/45 rounded-xl p-3 text-sm text-[#2B211A] placeholder:text-[#8A6A3F]/50 outline-none focus:border-[#4E3626] font-sans transition-colors resize-y"
                />
              </div>

              {/* Status Publikasi */}
              <div className="border-t border-[#B8926A]/25 pt-4 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsActive}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setFormIsActive(next);
                      if (!next) setFormIsFeatured(false);
                    }}
                    className="w-4 h-4 accent-[#4E3626] rounded-xl cursor-pointer"
                  />
                  <span className="text-xs font-sans text-[#2B211A]">
                    Tampilkan katalog ini secara aktif di katalog publik
                  </span>
                </label>

                <label
                  className={`flex items-center gap-2.5 ${
                    formIsActive ? "cursor-pointer" : "opacity-50 cursor-not-allowed"
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={!formIsActive}
                    checked={formIsActive && formIsFeatured}
                    onChange={(e) => setFormIsFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#4E3626] rounded-xl cursor-pointer disabled:cursor-not-allowed"
                  />
                  <span className="text-xs font-sans text-[#2B211A]">
                    Tampilkan di beranda{" "}
                    <span className="text-[#8A6A3F]">(maksimal 3 produk unggulan)</span>
                  </span>
                </label>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#B8926A]/30">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isPending}
                  className="h-10 px-4 text-[11px] uppercase tracking-[0.14em] text-[#6E5A4B] hover:text-[#2B211A] font-sans rounded-full transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending || isUploading}
                  className="h-10 px-6 bg-[#4E3626] hover:bg-[#2B211A] disabled:bg-[#B8926A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {isPending ? "Menyimpan..." : editingProduct ? "Perbarui Katalog" : "Simpan Katalog"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tabel Produk Atelier Ledger */}
      <div className="border border-[#B8926A]/35 bg-[#FAF7F2] overflow-x-auto rounded-2xl shadow-[var(--shadow-soft)]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#B8926A]/35 bg-[#F2EBE1]/70">
              <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans font-medium w-16">
                Foto
              </th>
              <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans font-medium">
                Nama Katalog
              </th>
              <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans font-medium">
                Kategori
              </th>
              <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans font-medium">
                Tipe Boks
              </th>
              <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans font-medium text-right">
                Harga Sewa/Beli
              </th>
              <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans font-medium text-center">
                Status
              </th>
              <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans font-medium text-center">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#B8926A]/25 font-sans text-sm">
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[#7B5841]">
                  Tidak ada koleksi katalog pada kategori ini.
                </td>
              </tr>
            ) : (
              filteredProducts.map((prod) => (
                <tr
                  key={prod.id}
                  className={`hover:bg-[#F2EBE1]/40 transition-colors ${
                    !prod.isActive ? "opacity-60 bg-[#F2EBE1]/20" : ""
                  }`}
                >
                  {/* Foto */}
                  <td className="py-3 px-4">
                    <div className="w-12 h-12 relative overflow-hidden border border-[#B8926A]/30 rounded-full bg-[#F2EBE1]">
                      {prod.imageUrl ? (
                        <Image
                          src={prod.imageUrl}
                          alt={prod.name}
                          fill
                          className="object-cover"
                          sizes="48px"
                          unoptimized={prod.imageUrl.startsWith("data:")}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[9px] text-[#8A6A3F]">
                          N/A
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Nama & Deskripsi */}
                  <td className="py-3 px-4">
                    <p className="font-medium text-[#2B211A] leading-snug">
                      {prod.name}
                    </p>
                    <p className="text-xs text-[#6E5A4B] line-clamp-1 max-w-xs mt-0.5">
                      {prod.description}
                    </p>
                  </td>

                  {/* Kategori Badge */}
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] font-sans rounded-xl ${
                        prod.category === ProductCategory.MAHAR
                          ? "bg-[#7B5841]/15 text-[#4E3626] font-medium"
                          : "bg-[#B8926A]/25 text-[#2B211A] font-medium"
                      }`}
                    >
                      {prod.category}
                    </span>
                  </td>

                  {/* Tipe Boks */}
                  <td className="py-3 px-4 text-xs text-[#6E5A4B]">
                    {prod.boxType ? (
                      <span className="font-medium text-[#2B211A]">
                        {prod.boxType.name}
                      </span>
                    ) : (
                      <span className="text-[#8A6A3F] italic">
                        Tanpa Boks (Mahar)
                      </span>
                    )}
                  </td>

                  {/* Harga Rupiah Tabular */}
                  <td className="py-3 px-4 text-right tabular-nums font-medium text-[#2B211A]">
                    {formatRupiah(prod.price)}
                  </td>

                  {/* Status Toggle Cepat */}
                  <td className="py-3 px-4 text-center">
                    <div className="flex flex-col items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggleActive(prod)}
                        className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] font-sans rounded-xl border transition-colors cursor-pointer ${
                          prod.isActive
                            ? "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                            : "bg-stone-100 border-stone-300 text-stone-600 hover:bg-stone-200"
                        }`}
                        title="Klik untuk ubah status aktif/nonaktif"
                      >
                        {prod.isActive ? "Aktif" : "Nonaktif"}
                      </button>

                      <button
                        type="button"
                        disabled={isPending || !prod.isActive}
                        onClick={() => handleToggleFeatured(prod)}
                        className={`px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em] font-sans rounded-full border transition-colors ${
                          !prod.isActive
                            ? "bg-stone-50 border-stone-200 text-stone-400 cursor-not-allowed"
                            : prod.isFeatured
                            ? "bg-[#F2EBE1] border-[#B8926A] text-[#4E3626] font-medium cursor-pointer"
                            : "bg-transparent border-[#B8926A]/35 text-[#8A6A3F] hover:border-[#4E3626] hover:text-[#4E3626] cursor-pointer"
                        }`}
                        title="Tampilkan di beranda (maks. 3 produk)"
                      >
                        {prod.isFeatured ? "Unggulan Beranda" : "Tampilkan di Beranda"}
                      </button>
                    </div>
                  </td>

                  {/* Aksi */}
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => openEditModal(prod)}
                        className="text-[11px] uppercase tracking-[0.14em] text-[#4E3626] hover:text-[#2B211A] border-b border-[#4E3626]/40 hover:border-[#4E3626] pb-0.5 transition-colors cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(prod)}
                        className="text-[11px] uppercase tracking-[0.14em] text-red-700 hover:text-red-950 border-b border-red-300 hover:border-red-700 pb-0.5 transition-colors cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Hapus Katalog"
        confirmLabel="Ya, hapus"
        variant="destructive"
        description={
          <>
            Apakah Anda yakin ingin menghapus katalog{" "}
            <span className="font-semibold text-[#4E3626]">
              &ldquo;{deleteTarget?.name}&rdquo;
            </span>{" "}
            secara permanen dari katalog studio?
          </>
        }
        isLoading={isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
