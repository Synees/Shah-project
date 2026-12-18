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
    <footer className="bg-[#4E3626] text-[#FAF7F2] border-t border-[#B8926A]/45 rounded-t-[2.5rem] md:rounded-t-[4rem] -mt-8 md:-mt-12 relative z-10">
      <div className="max-w-7xl mx-auto px-6 sm:px-10 pt-16 pb-14 space-y-10">
        {/* Wordmark */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <p className="font-heading font-normal text-4xl sm:text-5xl text-[#FAF7F2] tracking-wide">
            Shah Project
          </p>
        </div>

        {/* Sekat garis 1px */}
        <div className="h-px bg-[#B8926A]/35" aria-hidden="true" />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Tautan Navigasi */}
          <div className="md:col-span-5 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#D4B996] font-sans">
              Navigasi
            </p>
            <nav aria-label="Navigasi kaki halaman" className="flex flex-wrap gap-x-6 gap-y-2">
              <Link
                href="/"
                className="text-xs text-[#FAF7F2]/90 hover:text-white font-sans transition-colors"
              >
                Beranda
              </Link>
              <Link
                href="/#tentang"
                className="text-xs text-[#FAF7F2]/90 hover:text-white font-sans transition-colors"
              >
                Tentang
              </Link>
              <Link
                href="/#layanan"
                className="text-xs text-[#FAF7F2]/90 hover:text-white font-sans transition-colors"
              >
                Layanan
              </Link>
              <Link
                href="/katalog"
                className="text-xs text-[#FAF7F2]/90 hover:text-white font-sans transition-colors"
              >
                Katalog
              </Link>
            </nav>
          </div>

          {/* Blok Kontak */}
          <div className="md:col-span-7 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#D4B996] font-sans">
              Kontak Studio
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs font-sans">
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Hubungi Studio via WhatsApp"
                  className="inline-flex items-center gap-2 px-4 py-2 border border-[#B8926A]/55 hover:border-[#FAF7F2] bg-[#FAF7F2]/10 hover:bg-[#FAF7F2]/20 text-[#FAF7F2] rounded-full transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4 text-[#FAF7F2]" />
                  <span>WhatsApp</span>
                </a>
              ) : (
                <span className="text-[#F2EBE1]/75">Kontak studio segera tersedia</span>
              )}

              {hasInstagram && (
                <a
                  href={`https://instagram.com/${instagramClean}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Instagram @${instagramClean}`}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-[#B8926A]/55 hover:border-[#FAF7F2] bg-[#FAF7F2]/10 hover:bg-[#FAF7F2]/20 text-[#FAF7F2] rounded-full transition-colors"
                >
                  <InstagramIcon className="w-4 h-4 text-[#FAF7F2]" />
                  <span>@{instagramClean}</span>
                </a>
              )}

              {mapsHref && (
                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Lokasi Studio: ${siteConfig.studioAddress}`}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-[#B8926A]/55 hover:border-[#FAF7F2] bg-[#FAF7F2]/10 hover:bg-[#FAF7F2]/20 text-[#FAF7F2] rounded-full transition-colors"
                >
                  <MapPin className="w-4 h-4 text-[#FAF7F2] flex-shrink-0" />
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
