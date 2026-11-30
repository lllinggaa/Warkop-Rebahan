/**
 * Utilitas QRIS EMVCo (diporting dari hariq21/web-kasir).
 * Parse TLV -> set tag 01 = '12' (dinamis) -> set tag 54 = nominal -> CRC16-CCITT.
 */

export interface QrisInfo {
  merchantName?: string;
  merchantCity?: string;
  nmid?: string;
  acquirer?: string;
}

/** CRC16-CCITT (poly 0x1021, init 0xFFFF). */
export function crc16(data: string): string {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if (crc & 0x8000) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc <<= 1;
      }
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Parse payload EMVCo menjadi map tag -> value (level teratas). */
export function parseTLV(payload: string): Record<string, string> {
  const tags: Record<string, string> = {};
  let i = 0;
  while (i < payload.length) {
    if (i + 4 > payload.length) break;
    const tag = payload.slice(i, i + 2);
    const length = Number.parseInt(payload.slice(i + 2, i + 4), 10);
    if (Number.isNaN(length)) break;
    const value = payload.slice(i + 4, i + 4 + length);
    tags[tag] = value;
    i += 4 + length;
  }
  return tags;
}

/** Cek apakah string terlihat seperti payload QRIS yang valid. */
export function isValidQrisPayload(payload: string): boolean {
  if (!payload || payload.length < 20) return false;
  if (!payload.startsWith("0002")) return false;
  const tags = parseTLV(payload);
  return Boolean(tags["00"]) && payload.includes("6304");
}

/**
 * Ubah QRIS statis menjadi QRIS dinamis dengan nominal tertentu.
 * Tag 54 = Transaction Amount, tag 01 = 12 (dynamic).
 */
export function buildDynamicQris(staticPayload: string, amount: number): string {
  const clean = staticPayload.replace(/[\r\n\t]+/g, "").trim();
  if (!isValidQrisPayload(clean)) {
    throw new Error("Payload QRIS tidak valid.");
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Nominal harus lebih dari 0.");
  }

  const tags = parseTLV(clean);
  tags["01"] = "12";
  tags["54"] = String(Math.round(amount));

  let body = "";
  for (const tag of Object.keys(tags).sort()) {
    if (tag === "63") continue;
    const value = tags[tag];
    body += `${tag}${String(value.length).padStart(2, "0")}${value}`;
  }
  body += "6304";
  return body + crc16(body);
}

/** Ambil informasi merchant dari payload supaya form pengaturan terisi otomatis. */
export function extractQrisInfo(payload: string): QrisInfo {
  const tags = parseTLV(payload.trim());
  const info: QrisInfo = {
    merchantName: tags["59"] || undefined,
    merchantCity: tags["60"] || undefined,
  };

  const nmidMatch = payload.match(/ID\d{13,}/);
  if (nmidMatch) info.nmid = nmidMatch[0];

  for (const root of ["26", "51"]) {
    const sub = tags[root];
    if (!sub) continue;
    const subTags = parseTLV(sub);
    if (!info.nmid && subTags["02"]) info.nmid = subTags["02"];
    if (subTags["00"]) info.acquirer = subTags["00"];
  }

  return info;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Gagal membaca file."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal memuat gambar."));
    img.src = src;
  });
}

/**
 * Baca isi QR dari sebuah foto menggunakan jsQR.
 */
export async function decodeQrisImage(file: File): Promise<string> {
  const { default: jsQR } = await import("jsqr");
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);

  const targets = [1024, 640, Math.max(img.width, img.height)];
  const tried = new Set<number>();

  for (const target of targets) {
    const scale = Math.min(1, target / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    if (tried.has(w)) continue;
    tried.add(w);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) continue;
    ctx.drawImage(img, 0, 0, w, h);

    const imageData = ctx.getImageData(0, 0, w, h);
    const result = jsQR(imageData.data, w, h, { inversionAttempts: "attemptBoth" });
    if (result?.data && isValidQrisPayload(result.data)) {
      return result.data;
    }
  }

  throw new Error(
    "QR tidak terbaca. Pastikan foto QRIS tajam, terang, dan tidak terpotong."
  );
}
