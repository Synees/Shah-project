"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createBoxType,
  updateBoxType,
  deleteBoxType,
} from "@/lib/actions/box-type";
import { ConfirmModal } from "@/components/ui/confirm-modal";

interface BoxTypeItem {
  id: string;
  name: string;
  description: string | null;
  totalQuota: number;
  _count: {
    products: number;
  };
}

interface BoxClientProps {
  initialBoxes: BoxTypeItem[];
}

export function BoxClient({ initialBoxes }: BoxClientProps) {
  const router = useRouter();
  const [boxes, setBoxes] = useState<BoxTypeItem[]>(initialBoxes);
  const [prevInitial, setPrevInitial] = useState<BoxTypeItem[]>(initialBoxes);

  // Sync state if initialBoxes prop changes from server
  if (prevInitial !== initialBoxes) {
    setPrevInitial(initialBoxes);
    setBoxes(initialBoxes);
  }

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBox, setEditingBox] = useState<BoxTypeItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BoxTypeItem | null>(null);

  // Controlled form states
  const [formName, setFormName] = useState("");
  const [formTotalQuotaStr, setFormTotalQuotaStr] = useState("10");
  const [formDescription, setFormDescription] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function openCreateModal() {
    setEditingBox(null);
    setFormName("");
    setFormTotalQuotaStr("10");
    setFormDescription("");
    setError(null);
    setSuccessMessage(null);
    setIsModalOpen(true);
  }

  function openEditModal(box: BoxTypeItem) {
    setEditingBox(box);
    setFormName(box.name);
    setFormTotalQuotaStr(String(box.totalQuota));
    setFormDescription(box.description ?? "");
    setError(null);
    setSuccessMessage(null);
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingBox(null);
    setError(null);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const trimmedName = formName.trim();
    const quotaNum = Number(formTotalQuotaStr);

    if (!trimmedName) {
      setError("Nama tipe boks wajib diisi.");
      return;
    }

    if (isNaN(quotaNum) || quotaNum < 1 || formTotalQuotaStr.trim() === "") {
      setError("Kapasitas kuota fisik per hari minimal 1 unit.");
      return;
    }

    const formData = new FormData();
    formData.append("name", trimmedName);
    formData.append("totalQuota", String(Math.floor(quotaNum)));
    if (formDescription.trim()) {
      formData.append("description", formDescription.trim());
    }

    startTransition(async () => {
      const result = editingBox
        ? await updateBoxType(editingBox.id, formData)
        : await createBoxType(formData);

      if (result.success) {
        // Update tabel seketika tanpa perlu refresh halaman
        if (result.data) {
          const savedBox = result.data;
          setBoxes((prev) => {
            const exists = prev.some((b) => b.id === savedBox.id);
            if (exists) {
              return prev.map((b) => (b.id === savedBox.id ? savedBox : b));
            } else {
              return [...prev, savedBox];
            }
          });
        }

        setSuccessMessage(
          editingBox
            ? `Tipe boks "${trimmedName}" berhasil diperbarui.`
            : `Tipe boks "${trimmedName}" berhasil ditambahkan ke inventaris studio.`
        );
        closeModal();
        router.refresh();
      } else {
        setError(result.error ?? "Terjadi kesalahan saat menyimpan data.");
      }
    });
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;

    setError(null);
    setSuccessMessage(null);
    startTransition(async () => {
      const result = await deleteBoxType(target.id);
      if (result.success) {
        setBoxes((prev) => prev.filter((b) => b.id !== target.id));
        setSuccessMessage(`Tipe boks "${target.name}" berhasil dihapus.`);
        setDeleteTarget(null);
        router.refresh();
      } else {
        setError(result.error ?? "Gagal menghapus tipe boks.");
        setDeleteTarget(null);
      }
    });
  }

  return (
    <div className="space-y-8">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#B8926A]/30 pb-6">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl text-[#4E3626] tracking-wide">
            Tipe Boks Seserahan
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center self-start sm:self-auto h-11 px-5 bg-[#4E3626] hover:bg-[#2B211A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer"
        >
          + Tambah Tipe Boks
        </button>
      </div>

      {/* Pesan Sukses */}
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

      {/* MODAL / DRAWER TAMBAH & EDIT BOKS */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/40 backdrop-blur-[2px]">
          <div className="page-enter w-full max-w-lg bg-[#FAF7F2] border border-[#B8926A]/40 rounded-2xl shadow-[var(--shadow-soft)] max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#B8926A]/30 bg-[#F2EBE1]/70">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#8A6A3F] font-sans">
                  {editingBox ? "Penyuntingan Boks" : "Pendaftaran Boks"}
                </p>
                <h2 className="font-heading text-2xl text-[#4E3626]">
                  {editingBox ? `edit: ${editingBox.name}` : "Tambah Tipe Boks Baru"}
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

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-5">
              {error && (
                <p
                  role="alert"
                  className="text-xs text-red-700 bg-red-50 border-l-2 border-red-500 p-3 font-sans"
                >
                  {error}
                </p>
              )}

              {/* Nama Boks */}
              <div className="space-y-1.5">
                <label
                  htmlFor="name"
                  className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans"
                >
                  Nama Tipe Boks <span className="text-red-700">*</span>
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: Hexagonal Glass Box"
                  className="w-full bg-[#FAF7F2] border border-[#B8926A]/45 rounded-xl px-3.5 py-2.5 text-sm text-[#2B211A] placeholder:text-[#8A6A3F]/50 outline-none focus:border-[#4E3626] font-sans transition-colors"
                />
              </div>

              {/* Kuota Total */}
              <div className="space-y-1.5">
                <label
                  htmlFor="totalQuota"
                  className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans"
                >
                  Kapasitas Fisik Per Hari <span className="text-red-700">*</span>
                </label>
                <div className="relative">
                  <input
                    id="totalQuota"
                    type="number"
                    min="1"
                    required
                    value={formTotalQuotaStr}
                    onChange={(e) => setFormTotalQuotaStr(e.target.value)}
                    placeholder="10"
                    className="w-full bg-[#FAF7F2] border border-[#B8926A]/45 rounded-xl px-3.5 py-2.5 pr-16 text-sm text-[#2B211A] tabular-nums outline-none focus:border-[#4E3626] font-sans transition-colors"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#7B5841] font-sans pointer-events-none">
                    unit
                  </span>
                </div>
                <p className="text-[11px] text-[#7B5841] font-sans">
                  Batas unit maksimal yang dapat disewa klien pada tanggal acara yang sama.
                </p>
              </div>

              {/* Deskripsi */}
              <div className="space-y-1.5">
                <label
                  htmlFor="description"
                  className="block text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans"
                >
                  Karakteristik & Spesifikasi (Opsional)
                </label>
                <textarea
                  id="description"
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Dimensi fisik, material kaca, aksen kuningan, jenis engsel, dsb."
                  className="w-full bg-[#FAF7F2] border border-[#B8926A]/45 rounded-xl p-3 text-sm text-[#2B211A] placeholder:text-[#8A6A3F]/50 outline-none focus:border-[#4E3626] font-sans transition-colors resize-y"
                />
              </div>

              {/* Actions */}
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
                  disabled={isPending}
                  className="h-10 px-6 bg-[#4E3626] hover:bg-[#2B211A] disabled:bg-[#B8926A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {isPending ? "Menyimpan..." : editingBox ? "Perbarui Boks" : "Simpan Tipe Boks"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tabel Atelier Ledger */}
      <div className="border border-[#B8926A]/35 bg-[#FAF7F2] overflow-x-auto rounded-2xl shadow-[var(--shadow-soft)]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#B8926A]/35 bg-[#F2EBE1]/70">
              <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans font-medium">
                Nama Tipe Boks
              </th>
              <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans font-medium">
                Karakteristik
              </th>
              <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans font-medium text-right">
                Jumlah
              </th>
              <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans font-medium text-right">
                Produk Terkait
              </th>
              <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans font-medium text-center">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#B8926A]/25 font-sans text-sm">
            {boxes.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[#7B5841]">
                  Belum ada tipe boks seserahan yang terdaftar di studio.
                </td>
              </tr>
            ) : (
              boxes.map((box) => (
                <tr
                  key={box.id}
                  className="hover:bg-[#F2EBE1]/40 transition-colors"
                >
                  <td className="py-4 px-4 font-medium text-[#2B211A]">
                    {box.name}
                  </td>
                  <td className="py-4 px-4 text-[#6E5A4B] text-xs max-w-xs truncate">
                    {box.description || "—"}
                  </td>
                  <td className="py-4 px-4 text-right text-[#2B211A] tabular-nums font-medium">
                    {box.totalQuota} <span className="text-xs text-[#7B5841] font-normal">unit</span>
                  </td>
                  <td className="py-4 px-4 text-right tabular-nums text-[#6E5A4B]">
                    {box._count.products}{" "}
                    <span className="text-xs text-[#7B5841]">item</span>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => openEditModal(box)}
                        className="text-[11px] uppercase tracking-[0.14em] text-[#4E3626] hover:text-[#2B211A] border-b border-[#4E3626]/40 hover:border-[#4E3626] pb-0.5 transition-colors cursor-pointer"
                      >
                        edit
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => setDeleteTarget(box)}
                        className="text-[11px] uppercase tracking-[0.14em] text-red-700 hover:text-red-950 border-b border-red-300 hover:border-red-700 pb-0.5 transition-colors cursor-pointer disabled:opacity-50"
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
        title="Hapus Tipe Boks"
        confirmLabel="Ya, hapus"
        variant="destructive"
        description={
          <>
            Apakah Anda yakin ingin menghapus tipe boks{" "}
            <span className="font-semibold text-[#4E3626]">
              &ldquo;{deleteTarget?.name}&rdquo;
            </span>{" "}?
          </>
        }
        isLoading={isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
