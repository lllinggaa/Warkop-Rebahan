import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getStoreSettings, saveStoreSettings } from "@/lib/db";
import type { StoreSettings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const settings = await getStoreSettings();
  return NextResponse.json({ ok: true, settings });
}

export async function PUT(req: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: Partial<StoreSettings>;
  try {
    body = (await req.json()) as Partial<StoreSettings>;
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const saved = await saveStoreSettings({
    qrisStaticString: body.qrisStaticString ?? null,
    qrisImage: body.qrisImage ?? null,
    merchantName: String(body.merchantName || "Warkop Rebahan").trim(),
    qrisNmid: String(body.qrisNmid || "").trim(),
    gopayEnabled: Boolean(body.gopayEnabled),
    gopayEmail: String(body.gopayEmail || "").trim(),
    gopayPassword: String(body.gopayPassword || ""),
    gopayToken: String(body.gopayToken || "").trim(),
    gopayMerchantId: String(body.gopayMerchantId || "").trim(),
  });

  return NextResponse.json({ ok: true, settings: saved });
}
