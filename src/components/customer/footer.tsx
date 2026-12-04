import Link from "next/link";
import { siteConfig } from "@/lib/site-config";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp";

export function CustomerFooter() {
  const hasWhatsapp = Boolean(siteConfig.whatsappNumber);
  const hasAddress = Boolean(siteConfig.studioAddress);
  const hasInstagram = Boolean(siteConfig.instagramHandle);

  const whatsappHref = hasWhatsapp
    ? `https://wa.me/${normalizeWhatsAppNumber(siteConfig.whatsappNumber)}`
    : null;
  const instagramClean = siteConfig.instagramHandle.replace(/^@/, "");

  return (
    <footer className="bg-[#F2EBE1]/65 border-t border-[#B8926A]/35 mt-auto">
      <div className="max-w-7xl mx-auto px-6 sm:px-10 py-14 space-y-10">
        {/* Wordmark */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <p className="font-heading text-4xl sm:text-5xl text-[#4E3626] tracking-wide">
            Shah Project
          </p>
          <p className="text-xs text-[#7B5841] font-sans">
            Perangkaian Mahar &amp; Boks Seserahan
          </p>
        </div>

        {/* Sekat garis 1px */}
        <div className="h-px bg-[#B8926A]/35" aria-hidden="true" />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Tautan Navigasi */}
          <div className="md:col-span-5 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
              Navigasi
            </p>
            <nav aria-label="Navigasi kaki halaman" className="flex flex-wrap gap-x-6 gap-y-2">
              <Link
                href="/"
                className="text-xs text-[#4E3626] hover:text-[#2B211A] font-sans"
              >
                Beranda
              </Link>
              <Link
                href="/#tentang"
                className="text-xs text-[#4E3626] hover:text-[#2B211A] font-sans"
              >
                Tentang
              </Link>
              <Link
                href="/#layanan"
                className="text-xs text-[#4E3626] hover:text-[#2B211A] font-sans"
              >
                Layanan
              </Link>
              <Link
                href="/katalog"
                className="text-xs text-[#4E3626] hover:text-[#2B211A] font-sans"
              >
                Katalog
              </Link>
            </nav>
          </div>

          {/* Blok Kontak */}
          <div className="md:col-span-7 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E5A4B] font-sans">
              Kontak Studio
            </p>
            <div className="space-y-2 text-xs text-[#2B211A] font-sans">
              {whatsappHref ? (
                <p>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center border-b border-[#4E3626]/40 hover:border-[#4E3626] text-[#4E3626] hover:text-[#2B211A] pb-0.5 transition-colors"
                  >
                    Hubungi via WhatsApp
                  </a>
                </p>
              ) : (
                <p className="text-[#7B5841]">Kontak studio segera tersedia</p>
              )}

              {hasAddress ? (
                <p className="text-[#6E5A4B]">{siteConfig.studioAddress}</p>
              ) : (
                <p className="text-[#7B5841]">Alamat studio segera tersedia</p>
              )}

              {hasInstagram ? (
                <p>
                  <a
                    href={`https://instagram.com/${instagramClean}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#4E3626] hover:text-[#2B211A] underline underline-offset-4"
                  >
                    @{instagramClean}
                  </a>
                </p>
              ) : (
                <p className="text-[#7B5841]">Akun Instagram segera tersedia</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
