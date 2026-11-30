import { getSessionUser } from "@/lib/auth";
import { saveStoreSettings } from "@/lib/db";
import { ensureGopaySession } from "@/lib/gopay-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return Response.json(
      { ok: false, error: "Hanya Admin yang dapat menguji koneksi GoPay Merchant." },
      { status: 403 }
    );
  }

  let body: {
    email?: string;
    password?: string;
    token?: string;
    merchantId?: string;
    force?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "Body JSON tidak valid." },
      { status: 400 }
    );
  }

  const email = (body.email || "").trim();
  const password = body.password || "";
  const token = (body.token || "").trim();
  if (!token && (!email || !password)) {
    return Response.json(
      { ok: false, error: "Isi email/password atau token terlebih dahulu." },
      { status: 400 }
    );
  }

  try {
    const force = Boolean(body.force ?? Boolean(email && password));
    const session = await ensureGopaySession(
      { email, password, token, merchantId: body.merchantId },
      force,
      user.userId
    );

    await saveStoreSettings({
      gopayEnabled: true,
      gopayEmail: email,
      gopayPassword: password,
      gopayToken: session.token,
      gopayMerchantId: session.merchantId,
    });

    return Response.json({
      ok: true,
      token: session.token,
      merchantId: session.merchantId,
      merchantName: session.merchantName,
      source: session.source,
      reused: session.reused,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Login GoPay gagal.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }
}
