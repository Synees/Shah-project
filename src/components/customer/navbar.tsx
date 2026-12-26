import Link from "next/link";
import Image from "next/image";
import { auth, signOut } from "@/auth";
import { MobileNav } from "@/components/customer/mobile-nav";

async function handleSignOut() {
  "use server";
  await signOut({ redirectTo: "/" });
}

export async function CustomerNavbar() {
  const session = await auth();
  const isLoggedIn = Boolean(session?.user);
  const isAdmin = session?.user?.role === "ADMIN";

  const navLinks = [
    { href: "/", label: "Beranda" },
    { href: "/#tentang", label: "Tentang" },
    { href: "/#layanan", label: "Layanan" },
    { href: "/katalog", label: "Katalog" },
    ...(isLoggedIn ? [{ href: "/pesanan", label: "Pesanan Saya" }] : []),
    ...(isAdmin ? [{ href: "/admin", label: "Dasbor Admin" }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2] border-b border-[#B8926A]/35 relative">
      <div className="max-w-7xl mx-auto px-6 sm:px-10 h-20 flex items-center justify-between gap-6">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-3 text-[#4E3626] hover:text-[#2B211A] transition-colors"
        >
          <Image
            src="/images/logo-shah.png"
            alt="Shah Project"
            width={32}
            height={44}
            sizes="44px"
            className="h-11 w-auto object-contain"
            priority
          />
          <span className="font-heading text-2xl tracking-wide">
            Shah Project
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7"
        >
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="relative pb-1 text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] hover:text-[#2B211A] font-sans transition-colors whitespace-nowrap after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-px after:w-full after:bg-[#4E3626] after:origin-left after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-300"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Auth Action */}
        <div className="hidden md:flex items-center">
          {isLoggedIn ? (
            <form action={handleSignOut}>
              <button
                type="submit"
                className="h-9 px-4 border border-[#B8926A]/50 hover:border-[#4E3626] text-[#4E3626] hover:text-[#2B211A] text-[11px] uppercase tracking-[0.14em] font-sans rounded-full transition-colors cursor-pointer"
              >
                Keluar
              </button>
            </form>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center justify-center h-10 px-6 bg-[#4E3626] hover:bg-[#2B211A] text-white text-xs font-semibold uppercase tracking-[0.16em] font-sans rounded-full shadow-[var(--shadow-soft)] transition-colors"
            >
              Masuk
            </Link>
          )}
        </div>

        {/* Mobile Nav */}
        <MobileNav
          links={navLinks}
          isLoggedIn={isLoggedIn}
          signOutAction={handleSignOut}
        />
      </div>
    </header>
  );
}
