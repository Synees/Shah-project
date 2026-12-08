import Link from "next/link";
import { MapPin } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp";

function WhatsAppIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

function InstagramIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function CustomerFooter() {
  const hasWhatsapp = Boolean(siteConfig.whatsappNumber);
  const hasAddress = Boolean(siteConfig.studioAddress);
  const hasInstagram = Boolean(siteConfig.instagramHandle);

  const whatsappHref = hasWhatsapp
    ? `https://wa.me/${normalizeWhatsAppNumber(siteConfig.whatsappNumber)}`
    : null;
  const instagramClean = siteConfig.instagramHandle.replace(/^@/, "");
  const mapsHref = siteConfig.studioMapsUrl
    ? siteConfig.studioMapsUrl
    : hasAddress
    ? `https://maps.google.com/?q=${encodeURIComponent(siteConfig.studioAddress)}`
    : null;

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
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#2B211A] font-sans">
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Hubungi Studio via WhatsApp"
                  className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#B8926A]/45 hover:border-[#4E3626] bg-[#FAF7F2] text-[#4E3626] hover:text-[#2B211A] rounded-[2px] transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4 text-[#4E3626]" />
                  <span>WhatsApp</span>
                </a>
              ) : (
                <span className="text-[#7B5841]">Kontak studio segera tersedia</span>
              )}

              {hasInstagram && (
                <a
                  href={`https://instagram.com/${instagramClean}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Instagram @${instagramClean}`}
                  className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#B8926A]/45 hover:border-[#4E3626] bg-[#FAF7F2] text-[#4E3626] hover:text-[#2B211A] rounded-[2px] transition-colors"
                >
                  <InstagramIcon className="w-4 h-4 text-[#4E3626]" />
                  <span>@{instagramClean}</span>
                </a>
              )}

              {mapsHref && (
                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Lokasi Studio: ${siteConfig.studioAddress}`}
                  className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#B8926A]/45 hover:border-[#4E3626] bg-[#FAF7F2] text-[#4E3626] hover:text-[#2B211A] rounded-[2px] transition-colors"
                >
                  <MapPin className="w-4 h-4 text-[#4E3626] flex-shrink-0" />
                  <span>{siteConfig.studioAddress}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
