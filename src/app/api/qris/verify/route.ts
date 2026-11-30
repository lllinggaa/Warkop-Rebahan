import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  cancelUnpaidOrderForUser,
  getOrderByIdForUser,
  getStoreSettings,
  listUsedMerchantTxIds,
  markOrderPaidByQris,
  saveStoreSettings,
} from "@/lib/db";
import { findMatchingTransaction } from "@/lib/gopay";
import { fetchMerchantTransactions } from "@/lib/gopay-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const QRIS_EXPIRY_MS = 5 * 60 * 1000;

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body: { orderId?: number; action?: "verify" | "cancel" };
  try {
    body = (await req.json()) as { orderId?: number; action?: "verify" | "cancel" };
  } catch {
    return NextResponse.json({ ok: false, error: "Body tidak valid." }, { status: 400 });
  }

  const orderId = Number(body.orderId || 0);
  if (!Number.isFinite(orderId) || orderId <= 0) {
    return NextResponse.json({ ok: false, error: "Order ID tidak valid." }, { status: 400 });
  }

  const order = await getOrderByIdForUser(orderId, session.userId);
  if (!order) {
    return NextResponse.json({ ok: false, error: "Order tidak ditemukan." }, { status: 404 });
  }

  if (body.action === "cancel") {
    const cancelled = await cancelUnpaidOrderForUser(orderId, session.userId);
    return NextResponse.json({ ok: true, status: cancelled ? "Cancelled" : order.status });
  }

  // Already paid / processed
  if (order.status !== "Menunggu QRIS") {
    return NextResponse.json({
      ok: true,
      paid: order.status !== "Cancelled",
      status: order.status,
    });
  }

  const createdMs = Date.parse(order.created_at) || Date.now();
  if (Date.now() - createdMs > QRIS_EXPIRY_MS) {
    await cancelUnpaidOrderForUser(orderId, session.userId);
    return NextResponse.json({
      ok: true,
      paid: false,
      expired: true,
      status: "Cancelled",
    });
  }

  const settings = await getStoreSettings();
  if (!settings.gopayEnabled) {
    return NextResponse.json({
      ok: true,
      paid: false,
      autoCheckEnabled: false,
      status: order.status,
    });
  }

  if (!settings.gopayToken && !(settings.gopayEmail && settings.gopayPassword)) {
    return NextResponse.json({
      ok: false,
      paid: false,
      autoCheckEnabled: true,
      status: order.status,
      error: "Kredensial GoPay Merchant belum diatur Admin.",
    });
  }

  try {
    const endMs = Date.now();
    const startMs = Math.min(createdMs - 10 * 60 * 1000, endMs - 15 * 60 * 1000);
    const result = await fetchMerchantTransactions(
      {
        email: settings.gopayEmail,
        password: settings.gopayPassword,
        token: settings.gopayToken,
        merchantId: settings.gopayMerchantId,
        startMs,
        endMs,
      },
      1
    );

    // Persist refreshed token/merchantId if changed
    if (
      (result.token && result.token !== settings.gopayToken) ||
      (result.merchantId && result.merchantId !== settings.gopayMerchantId)
    ) {
      await saveStoreSettings({
        gopayToken: result.token,
        gopayMerchantId: result.merchantId,
      });
    }

    const usedTxIds = await listUsedMerchantTxIds();
    const matched = findMatchingTransaction(result.transactions, {
      expectedTotal: order.total,
      createdAfter: createdMs,
      usedTxIds,
    });

    if (matched) {
      const txKey = matched.id || `qris_${order.id}_${Date.now()}`;
      await markOrderPaidByQris(order.id, txKey);
      return NextResponse.json({
        ok: true,
        paid: true,
        status: "Paid",
        txId: txKey,
      });
    }

    return NextResponse.json({
      ok: true,
      paid: false,
      autoCheckEnabled: true,
      status: order.status,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal mengecek mutasi GoBiz.";
    return NextResponse.json({
      ok: false,
      paid: false,
      autoCheckEnabled: true,
      status: order.status,
      error: message,
    });
  }
}
