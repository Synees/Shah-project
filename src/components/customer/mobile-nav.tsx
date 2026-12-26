"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

interface NavLinkItem {
  href: string;
  label: string;
}

interface MobileNavProps {
  links: NavLinkItem[];
  isLoggedIn: boolean;
  signOutAction: () => Promise<void>;
}

export function MobileNav({ links, isLoggedIn, signOutAction }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="mobile-customer-menu"
        aria-label={isOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center justify-center w-10 h-10 border border-[#B8926A]/45 rounded-full text-[#4E3626] hover:border-[#4E3626] transition-colors cursor-pointer"
      >
        {isOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
      </button>

      {isOpen && (
        <div
          id="mobile-customer-menu"
          className="absolute left-0 right-0 top-full bg-[#FAF7F2] border-b border-[#B8926A]/35 px-6 py-6 space-y-4 z-40"
        >
          <nav aria-label="Navigasi seluler" className="flex flex-col space-y-3">
            {links.map((item, idx) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                style={{ animationDelay: `${idx * 45}ms` }}
                className="hero-enter-1 text-xs uppercase tracking-[0.16em] text-[#4E3626] hover:text-[#2B211A] py-1.5 font-sans"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="pt-4 border-t border-[#B8926A]/25">
            {isLoggedIn ? (
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="w-full h-10 border border-[#B8926A]/50 hover:border-[#4E3626] text-[#4E3626] text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer"
                >
                  Keluar
                </button>
              </form>
            ) : (
              <Link
                href="/login"
                onClick={() => setIsOpen(false)}
                className="inline-flex items-center justify-center w-full h-10 bg-[#4E3626] hover:bg-[#2B211A] text-white text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors"
              >
                Masuk
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
