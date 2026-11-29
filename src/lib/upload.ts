import fs from "fs/promises";
import path from "path";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export async function saveUploadedImage(
  file: File,
  folder: "product_images" | "uploads" | "profile_picture",
  prefix: string
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!ALLOWED_TYPES.has(file.type)) {
    return {
      ok: false,
      error: "Format gambar harus JPG, JPEG, PNG, atau WEBP.",
    };
  }
  if (file.size > 2 * 1024 * 1024) {
    return { ok: false, error: "Ukuran gambar maksimal 2MB." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const safeExt = ["jpg", "jpeg", "png", "webp"].includes(ext) ? ext : "png";
  const filename = `${prefix}_${Date.now()}.${safeExt}`;

  // On Vercel serverless, public/ is read-only; fall back to data URL cleanly.
  if (process.env.VERCEL) {
    return {
      ok: true,
      url: `data:${file.type};base64,${buffer.toString("base64")}`,
    };
  }

  try {
    const dir = path.join(process.cwd(), "public", folder);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, filename), buffer);
    return { ok: true, url: `/${folder}/${filename}` };
  } catch {
    return {
      ok: true,
      url: `data:${file.type};base64,${buffer.toString("base64")}`,
    };
  }
}
