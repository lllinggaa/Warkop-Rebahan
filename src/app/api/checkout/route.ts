import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getPublicQrisConfig, placeOrder } from "@/lib/db";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const paymentMethod = String(body.payment_method || "").trim();
  const address = String(body.address || "").trim();

  if (!address || !paymentMethod) {
    return NextResponse.json(
      { error: "Harap isi catatan pesanan dan pilih metode pembayaran." },
      { status: 400 }
    );
  }

  if (paymentMethod.toUpperCase() === "QRIS") {
    const qrisCfg = await getPublicQrisConfig();
    if (!qrisCfg.qrisStaticString) {
      return NextResponse.json(
        {
          error:
            "QRIS toko belum diatur oleh Admin. Silakan pilih metode pembayaran lain atau hubungi kasir.",
        },
        { status: 400 }
      );
    }
  }

  const result = await placeOrder(user.userId, paymentMethod, address);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, orderId: result.orderId });
}
