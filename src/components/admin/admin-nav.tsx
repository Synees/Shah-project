"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";

interface AdminNavProps {
  adminName?: string | null;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Ringkasan", exact: true },
  { href: "/admin/pesanan", label: "Pesanan", exact: false },
  { href: "/admin/katalog", label: "Katalog", exact: false },
  { href: "/admin/boks", label: "Tipe Boks", exact: false },
];

export function AdminNav({ adminName }: AdminNavProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await signOut({ callbackUrl: "/login", redirect: false });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-[#B8926A]/35 bg-[#FAF7F2] sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div className="flex items-center gap-6">
            <Link
              href="/admin"
              className="flex items-baseline gap-2.5 group"
            >
              <span className="font-heading text-2xl tracking-wide text-[#4E3626] group-hover:text-[#2B211A] transition-colors">
                Shah Project
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#B8926A] font-sans border-l border-[#B8926A]/40 pl-2.5">
                Panel Admin
              </span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1 pl-4 border-l border-[#B8926A]/25">
              {NAV_ITEMS.map((item) => {
                const isActive = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3.5 py-1.5 text-[11px] uppercase tracking-[0.16em] font-sans transition-colors rounded-[2px] ${
                      isActive
                        ? "text-[#2B211A] font-semibold bg-[#F2EBE1] border-b-2 border-[#4E3626]"
                        : "text-[#7B5841] hover:text-[#2B211A] hover:bg-[#F2EBE1]/60 border-b-2 border-transparent"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* User Info & Logout Button */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleLogout}
              className="text-[11px] uppercase tracking-[0.16em] text-[#7B5841] hover:text-[#2B211A] border border-[#B8926A]/40 hover:border-[#4E3626] px-3.5 py-1.5 rounded-[2px] transition-colors font-sans cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </div>

        {/* Mobile Navigation Sub-bar */}
        <div className="flex md:hidden overflow-x-auto py-2 gap-1 border-t border-[#B8926A]/20">
          {NAV_ITEMS.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap px-3 py-1 text-[10px] uppercase tracking-[0.16em] font-sans rounded-[2px] ${
                  isActive
                    ? "text-[#2B211A] font-semibold bg-[#F2EBE1]"
                    : "text-[#7B5841] hover:text-[#2B211A]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
}
