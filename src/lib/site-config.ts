export const siteConfig = {
  // TODO(ISI): Isi NEXT_PUBLIC_WHATSAPP_NUMBER di environment variable (contoh: 6281234567890)
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() ?? "",
  // TODO(ISI): Isi NEXT_PUBLIC_STUDIO_ADDRESS di environment variable
  studioAddress: process.env.NEXT_PUBLIC_STUDIO_ADDRESS?.trim() ?? "",
  // TODO(ISI): Isi NEXT_PUBLIC_STUDIO_MAPS_URL di environment variable (opsional, link Google Maps)
  studioMapsUrl: process.env.NEXT_PUBLIC_STUDIO_MAPS_URL?.trim() ?? "",
  // TODO(ISI): Isi NEXT_PUBLIC_INSTAGRAM_HANDLE di environment variable (tanpa @)
  instagramHandle: process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE?.trim() ?? "",
} as const;
