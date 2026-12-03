import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";

const ALLOWED_TYPES = ["image/webp", "image/jpeg", "image/png"];
const MAX_SIZE_BYTES = 1_000_000; // 1 MB

export async function POST(request: Request): Promise<NextResponse> {
  // Proteksi: wajib login
  await requireAuth();

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Request bukan multipart/form-data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "Field 'file' tidak ditemukan dalam form data." }, { status: 400 });
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json(
      { error: `Tipe file tidak diizinkan. Hanya WebP, JPEG, dan PNG yang diterima.` },
      { status: 400 }
    );
  }

  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json(
      { error: `Ukuran file melebihi batas maksimal 1 MB (ukuran saat ini: ${(file.size / 1024).toFixed(0)} KB).` },
      { status: 400 }
    );
  }

  try {
    const blob = await put(file.name, file, {
      access: "public",
      addRandomSuffix: true,
    });

    return NextResponse.json({ url: blob.url });
  } catch (err) {
    console.error("[/api/upload] put() error:", err);
    return NextResponse.json(
      { error: "Gagal mengunggah file ke penyimpanan cloud. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
