import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { SessionUser } from "./types";

const SESSION_COOKIE = "warkop_session";
const GUEST_COOKIE = "warkop_guest";
const SECRET =
  process.env.AUTH_SECRET || "warkop-rebahan-local-dev-secret-2026";

function sign(payloadBase64: string): string {
  return crypto
    .createHmac("sha256", SECRET)
    .update(payloadBase64)
    .digest("base64url");
}

export function encodeSignedPayload<T>(data: T): string {
  const payload = Buffer.from(JSON.stringify(data), "utf8").toString(
    "base64url"
  );
  const sig = sign(payload);
  return `${payload}.${sig}`;
}

export function decodeSignedPayload<T>(token: string | undefined): T | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = sign(payload);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    return JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as T;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  // PHP password_hash uses $2y$, while bcryptjs expects $2a$/$2b$
  const normalized = hash.startsWith("$2y$")
    ? "$2a$" + hash.slice(4)
    : hash;
  return bcrypt.compare(password, normalized);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return decodeSignedPayload<SessionUser>(token);
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const cookieStore = await cookies();
  const token = encodeSignedPayload(user);
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: Boolean(process.env.VERCEL),
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getGuestBuyerId(): Promise<number | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(GUEST_COOKIE)?.value;
  const parsed = decodeSignedPayload<{ userId: number }>(token);
  if (!parsed || !Number.isFinite(parsed.userId) || parsed.userId <= 0) {
    return null;
  }
  return parsed.userId;
}

export async function getOrCreateGuestBuyerId(): Promise<number> {
  const existing = await getGuestBuyerId();
  if (existing) return existing;

  const userId = crypto.randomInt(100000, 999999999);
  const cookieStore = await cookies();
  cookieStore.set(GUEST_COOKIE, encodeSignedPayload({ userId }), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: Boolean(process.env.VERCEL),
    maxAge: 60 * 60 * 24 * 7,
  });
  return userId;
}

export async function getBuyerId(): Promise<number | null> {
  const session = await getSessionUser();
  if (session) return session.userId;
  return getGuestBuyerId();
}

export async function getOrCreateBuyerId(): Promise<number> {
  const session = await getSessionUser();
  if (session) return session.userId;
  return getOrCreateGuestBuyerId();
}
