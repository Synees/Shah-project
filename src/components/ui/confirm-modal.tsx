"use client";

import { useEffect } from "react";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: React.ReactNode;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  description,
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isLoading) {
        onCancel();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={() => {
        if (!isLoading) onCancel();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px] transition-opacity duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#FAF7F2] border border-[#B8926A]/45 rounded-2xl shadow-[var(--shadow-soft)] overflow-hidden transition-transform duration-200 scale-100"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#B8926A]/30 bg-[#F2EBE1]/70">
          <h2
            id="confirm-modal-title"
            className="font-heading text-2xl text-[#4E3626] mt-0.5"
          >
            {title}
          </h2>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          <div className="text-sm text-[#2B211A] font-sans leading-relaxed">
            {description}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#B8926A]/25">
            <button
              type="button"
              disabled={isLoading}
              onClick={onCancel}
              className="h-10 px-4 text-[11px] uppercase tracking-[0.14em] text-[#6E5A4B] hover:text-[#2B211A] border border-[#B8926A]/40 hover:border-[#4E3626] font-sans rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              BATAL
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={onConfirm}
              className="h-10 px-5 bg-[#4E3626] hover:bg-[#2B211A] disabled:bg-[#B8926A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {isLoading ? "MENGHAPUS..." : "HAPUS"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
