/**
 * Server-only: sesi GoPay Merchant + ambil mutasi GoBiz (Vercel-safe).
 * Diporting dari hariq21/web-kasir dan disesuaikan agar aman di serverless Vercel (/tmp + DB settings).
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { extractTransactions } from "./gopay";

const GOBIZ_BASE_URL = process.env.GOBIZ_BASE_URL || "https://api.gobiz.co.id";
const GOPAY_MERCHANT_BASE_URL =
  process.env.GOPAY_MERCHANT_BASE_URL || "https://api.gojekapi.com";
const GOBIZ_CLIENT_ID = process.env.GOBIZ_CLIENT_ID || "go-biz-web-new";

const TRANSACTION_STATUSES = "SETTLEMENT,CAPTURE,REFUND,PARTIAL_REFUND";
const TRANSACTION_PAYMENT_TYPES =
  "QRIS,GOPAY,OFFLINE_CREDIT_CARD,OFFLINE_DEBIT_CARD,CREDIT_CARD";
const FETCH_SIZE = 100;
const TOKEN_VALIDATE_INTERVAL_MS = 5 * 60 * 1000;

export type SessionSource = "token" | "password";

interface CachedSession {
  email?: string;
  password?: string;
  token: string;
  merchantId: string;
  merchantName: string;
  source: SessionSource;
  validatedAt: number;
}

const cache = new Map<string, CachedSession>();

// Use os.tmpdir() so it never fails with EROFS on Vercel read-only filesystem
const STATE_DIR = path.join(os.tmpdir(), "warkop-gopay-state");
const STATE_FILE = path.join(STATE_DIR, "gopay-session.json");
let cacheLoaded = false;

function loadCacheOnce(): void {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try {
    const raw = fs.readFileSync(STATE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Record<string, CachedSession>;
    for (const [key, value] of Object.entries(parsed)) {
      if (value && value.token) cache.set(key, value);
    }
  } catch {
    /* belum ada file sesi */
  }
}

function persistCache(): void {
  try {
    fs.mkdirSync(STATE_DIR, { recursive: true });
    fs.writeFileSync(
      STATE_FILE,
      JSON.stringify(Object.fromEntries(cache), null, 2),
      { encoding: "utf8", mode: 0o600 }
    );
  } catch {
    /* gagal tulis tidak fatal */
  }
}

export function clearGopaySessions(): number {
  loadCacheOnce();
  const count = cache.size;
  cache.clear();
  try {
    if (fs.existsSync(STATE_FILE)) fs.unlinkSync(STATE_FILE);
  } catch {
    /* ignore */
  }
  return count;
}

function shortHash(value: string): string {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(hash).toString(36);
}

export interface GopayCredentials {
  email?: string;
  password?: string;
  token?: string;
  merchantId?: string;
}

function credKey(cred: GopayCredentials): string {
  if (cred.email && cred.password) {
    return `pw:${cred.email.toLowerCase()}:${shortHash(cred.password)}`;
  }
  if (cred.email) {
    return `email:${cred.email.toLowerCase()}`;
  }
  return `tok:${shortHash(cred.token || "")}`;
}

function gobizHeaders(uniqueId: string, token?: string): Record<string, string> {
  return {
    Accept: "application/json, text/plain, */*",
    "Accept-Language": "id",
    "Authentication-Type": "go-id",
    Authorization: token ? `Bearer ${token}` : "Bearer",
    Connection: "keep-alive",
    "Content-Type": "application/json",
    "Gojek-Country-Code": "ID",
    "Gojek-Timezone": "Asia/Jakarta",
    Origin: "https://portal.gofoodmerchant.co.id",
    Referer: "https://portal.gofoodmerchant.co.id/",
    "Sec-Fetch-Dest": "empty",
    "Sec-Fetch-Mode": "cors",
    "Sec-Fetch-Site": "cross-site",
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36",
    "X-AppVersion": "platform-v3.107.0-94ce5d57",
    "X-PhoneMake": "Windows 10 64-bit",
    "X-PhoneModel": "Chrome 149.0.0.0 on Windows 10 64-bit",
    "X-Platform": "Web",
    "X-User-Locale": "en-US",
    "X-User-Type": "merchant",
    "sec-ch-ua": '"Google Chrome";v="149", "Chromium";v="149", "Not)A;Brand";v="24"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
    "x-DeviceOS": "Web",
    "x-appId": "go-biz-web-dashboard",
    "x-uniqueid": uniqueId,
  };
}

function errorMessage(data: unknown, fallback = "Respon tidak diketahui."): string {
  if (!data || typeof data !== "object") return fallback;
  const obj = data as Record<string, unknown>;
  if (typeof obj.error_description === "string" && obj.error_description) {
    return obj.error_description;
  }
  if (typeof obj.error === "string" && obj.error) return obj.error;
  if (typeof obj.message === "string" && obj.message) return obj.message;
  if (Array.isArray(obj.errors) && obj.errors.length) {
    const first = obj.errors[0];
    if (first && typeof first === "object" && "message" in first) {
      return String((first as { message?: unknown }).message || fallback);
    }
  }
  return fallback;
}

async function postJson(
  url: string,
  body: unknown,
  headers: Record<string, string>
): Promise<{ status: number; data: Record<string, unknown> }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
    });
    const text = await res.text();
    let data: Record<string, unknown> = {};
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = { raw: text };
    }
    return { status: res.status, data };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "network error";
    throw new Error(`Gagal menghubungi server GoBiz (${url}): ${reason}`);
  } finally {
    clearTimeout(timer);
  }
}

function extractMerchantList(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.filter((x): x is Record<string, unknown> => !!x && typeof x === "object");
  }
  if (!payload || typeof payload !== "object") return [];
  const obj = payload as Record<string, unknown>;
  for (const key of ["merchants", "hits", "data"]) {
    const value = obj[key];
    if (Array.isArray(value)) {
      return value.map((item) =>
        item && typeof item === "object" && "_source" in item
          ? ((item as Record<string, unknown>)._source as Record<string, unknown>)
          : (item as Record<string, unknown>)
      );
    }
  }
  const hits = obj.hits;
  if (hits && typeof hits === "object") {
    const list = (hits as Record<string, unknown>).hits;
    if (Array.isArray(list)) {
      return list.map((item) =>
        item && typeof item === "object" && "_source" in item
          ? ((item as Record<string, unknown>)._source as Record<string, unknown>)
          : (item as Record<string, unknown>)
      );
    }
  }
  return [];
}

async function fetchMerchantId(token: string): Promise<{ merchantId: string; merchantName: string }> {
  const uniqueId = crypto.randomUUID();
  const { status, data } = await postJson(
    `${GOBIZ_BASE_URL}/v1/merchants/search`,
    { from: 0, to: 50, _source: ["id", "merchant_name"] },
    gobizHeaders(uniqueId, token)
  );

  if (status >= 400) {
    throw new Error(`Gagal mengambil Merchant ID (${status}): ${errorMessage(data)}`);
  }

  const merchants = extractMerchantList(data);
  const first = merchants[0];
  const merchantId = String(first?.id ?? first?.merchant_id ?? "").trim();
  const merchantName = String(first?.merchant_name ?? first?.name ?? "Merchant").trim();

  if (!merchantId) throw new Error("Merchant ID tidak ditemukan pada akun GoBiz ini.");
  return { merchantId, merchantName };
}

export interface LoginResult {
  token: string;
  merchantId: string;
  merchantName: string;
}

export async function loginGoBiz(email: string, password: string): Promise<LoginResult> {
  if (!email || !password) throw new Error("Email dan password GoPay Merchant wajib diisi.");

  const uniqueId = crypto.randomUUID();
  const headers = gobizHeaders(uniqueId);

  const validate = await postJson(
    `${GOBIZ_BASE_URL}/goid/login/request`,
    { email, login_type: "password", client_id: GOBIZ_CLIENT_ID },
    headers
  );
  if (validate.status >= 400) {
    const raw = errorMessage(validate.data);
    throw new Error(
      `Validasi email GoBiz gagal (${validate.status}): ${raw}. Masukkan Token GoPay Merchant langsung jika login password diblokir.`
    );
  }

  const tokenRes = await postJson(
    `${GOBIZ_BASE_URL}/goid/token`,
    { client_id: GOBIZ_CLIENT_ID, grant_type: "password", data: { email, password } },
    headers
  );
  if (tokenRes.status >= 400 || tokenRes.data.errors) {
    const raw = errorMessage(tokenRes.data);
    const hint =
      tokenRes.status === 403
        ? " GoBiz memblokir login password otomatis dari server cloud. Gunakan Token GoPay langsung di Pengaturan."
        : "";
    throw new Error(`Login GoBiz gagal (${tokenRes.status}): ${raw}.${hint}`);
  }

  const token = String(tokenRes.data.access_token ?? "").trim();
  if (!token) throw new Error("Login GoBiz tidak mengembalikan access_token.");

  const { merchantId, merchantName } = await fetchMerchantId(token);
  return { token, merchantId, merchantName };
}

export async function isTokenValid(token: string): Promise<boolean> {
  if (!token) return false;
  try {
    const { status } = await postJson(
      `${GOBIZ_BASE_URL}/v1/merchants/search`,
      { from: 0, to: 1, _source: ["id"] },
      gobizHeaders(crypto.randomUUID(), token)
    );
    return status >= 200 && status < 300;
  } catch {
    return false;
  }
}

export interface EnsureResult extends LoginResult {
  reused: boolean;
  source: SessionSource;
}

async function sessionFromToken(cred: GopayCredentials): Promise<LoginResult> {
  const token = (cred.token || "").trim();
  if (!token) throw new Error("Token GoPay kosong.");
  if (!(await isTokenValid(token))) {
    throw new Error("Token GoPay tidak valid atau sudah kedaluwarsa. Ambil token baru.");
  }
  if (cred.merchantId?.trim()) {
    return { token, merchantId: cred.merchantId.trim(), merchantName: "Merchant" };
  }
  const { merchantId, merchantName } = await fetchMerchantId(token);
  return { token, merchantId, merchantName };
}

function remember(
  key: string,
  session: LoginResult,
  source: SessionSource,
  email?: string,
  password?: string
): EnsureResult {
  const entry: CachedSession = {
    ...session,
    email,
    password,
    source,
    validatedAt: Date.now(),
  };
  cache.set(key, entry);
  persistCache();
  return { ...entry, reused: false };
}

export async function ensureGopaySession(
  cred: GopayCredentials,
  force = false,
  scopeId = 0
): Promise<EnsureResult> {
  loadCacheOnce();
  const scope = `u${scopeId}`;
  const key = `${scope}:${credKey(cred)}`;
  let cached = cache.get(key);

  if (!cached && cred.email) {
    const prefix = `${scope}:pw:${cred.email.toLowerCase()}:`;
    for (const [k, v] of cache.entries()) {
      if (k.startsWith(prefix) || k === `${scope}:email:${cred.email.toLowerCase()}`) {
        cached = v;
        break;
      }
    }
  }
  if (!cached && cred.merchantId) {
    for (const [k, v] of cache.entries()) {
      if (k.startsWith(`${scope}:`) && v.merchantId === cred.merchantId) {
        cached = v;
        break;
      }
    }
  }

  // Prefer saved valid token first so we don't needlessly re-login from cloud IP
  if (cred.token && !force) {
    if (cached && cached.token === cred.token && Date.now() - cached.validatedAt < TOKEN_VALIDATE_INTERVAL_MS) {
      return { ...cached, reused: true };
    }
    if (await isTokenValid(cred.token)) {
      const mId = cred.merchantId?.trim() || (await fetchMerchantId(cred.token)).merchantId;
      return remember(
        key,
        { token: cred.token, merchantId: mId, merchantName: cached?.merchantName || "Merchant" },
        "token",
        cred.email,
        cred.password
      );
    }
  }

  if (cached && !force) {
    const fresh = Date.now() - cached.validatedAt < TOKEN_VALIDATE_INTERVAL_MS;
    if (fresh || (await isTokenValid(cached.token))) {
      cached.validatedAt = Date.now();
      persistCache();
      return { ...cached, reused: true };
    }
  }

  const emailToUse = cred.email || cached?.email;
  const passwordToUse = cred.password || cached?.password;

  if (emailToUse && passwordToUse) {
    try {
      const loginRes = await loginGoBiz(emailToUse, passwordToUse);
      return remember(key, loginRes, "password", emailToUse, passwordToUse);
    } catch (error) {
      if (cached && (await isTokenValid(cached.token))) {
        cached.validatedAt = Date.now();
        persistCache();
        return { ...cached, reused: true };
      }
      if (cred.token && (await isTokenValid(cred.token))) {
        return remember(key, await sessionFromToken(cred), "token");
      }
      throw error;
    }
  }

  if (cred.token) {
    return remember(key, await sessionFromToken(cred), "token");
  }

  throw new Error("Masukkan email/password atau Token GoPay Merchant di Pengaturan QRIS.");
}

async function requestTransactions(
  token: string,
  merchantId: string,
  startMs: number,
  endMs: number
): Promise<{ status: number; payload: unknown }> {
  const params = new URLSearchParams({
    from: "0",
    size: String(FETCH_SIZE),
    statuses: TRANSACTION_STATUSES,
    payment_types: TRANSACTION_PAYMENT_TYPES,
    start_time: new Date(startMs).toISOString(),
    end_time: new Date(endMs).toISOString(),
    merchant_ids: merchantId,
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(
      `${GOPAY_MERCHANT_BASE_URL}/merchant-analytics/v2/merchants/transactions?${params.toString()}`,
      {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        signal: controller.signal,
        cache: "no-store",
      }
    );
    const text = await res.text();
    let payload: unknown = text;
    try {
      payload = JSON.parse(text);
    } catch {
      /* biarkan teks */
    }
    return { status: res.status, payload };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "network error";
    throw new Error(`Tidak bisa menghubungi API mutasi GoPay: ${reason}`);
  } finally {
    clearTimeout(timer);
  }
}

export interface FetchParams extends GopayCredentials {
  startMs: number;
  endMs: number;
}

export interface FetchResult {
  transactions: Record<string, unknown>[];
  merchantId: string;
  token: string;
  reusedToken: boolean;
  source: SessionSource;
}

export async function fetchMerchantTransactions(
  params: FetchParams,
  scopeId = 0
): Promise<FetchResult> {
  const cred: GopayCredentials = {
    email: params.email,
    password: params.password,
    token: params.token,
    merchantId: params.merchantId,
  };

  let session = await ensureGopaySession(cred, false, scopeId);
  let merchantId = params.merchantId?.trim() || session.merchantId;

  let { status, payload } = await requestTransactions(
    session.token,
    merchantId,
    params.startMs,
    params.endMs
  );

  if (status === 401) {
    session = await ensureGopaySession(cred, true, scopeId);
    merchantId = params.merchantId?.trim() || session.merchantId;
    const retry = await requestTransactions(
      session.token,
      merchantId,
      params.startMs,
      params.endMs
    );
    status = retry.status;
    payload = retry.payload;
  }

  if (status !== 200) {
    throw new Error(errorMessage(payload, `Merchant API error (${status})`));
  }

  return {
    transactions: extractTransactions(payload),
    merchantId,
    token: session.token,
    reusedToken: session.reused,
    source: session.source,
  };
}
