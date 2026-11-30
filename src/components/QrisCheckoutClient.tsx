"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import { QrisDisplay } from "./QrisDisplay";
import type { Order, PublicQrisConfig } from "@/lib/types";

const QRIS_TIMEOUT_MS = 5 * 60 * 1000;

function formatCountdown(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function QrisCheckoutClient({
  initialOrder,
  qrisConfig,
}: {
  initialOrder: Order;
  qrisConfig: PublicQrisConfig;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialOrder.status);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const createdMs = Date.parse(initialOrder.created_at) || Date.now();
  const expiresAt = createdMs + QRIS_TIMEOUT_MS;
  const [now, setNow] = useState(() => Date.now());

  const isWaiting = status === "Menunggu QRIS";
  const isPaid =
    status === "Paid" || status === "Ready To Pickup" || status === "Completed";
  const isCancelled = status === "Cancelled";

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const triggerConfetti = useCallback(() => {
    try {
      confetti({
        particleCount: 85,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#22c55e", "#10b981", "#34d399", "#ffffff"],
      });
    } catch {
      /* ignore */
    }
  }, []);

  const runVerify = useCallback(async () => {
    if (!isWaiting) return;
    setChecking(true);
    try {
      const res = await fetch("/api/qris/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: initialOrder.id, action: "verify" }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        paid?: boolean;
        expired?: boolean;
        status?: string;
        error?: string;
      };
      if (data.status && data.status !== status) {
        setStatus(data.status);
      }
      if (data.paid) {
        setCheckError(null);
        triggerConfetti();
        router.refresh();
      } else if (data.expired) {
        setStatus("Cancelled");
        router.refresh();
      } else if (data.error) {
        setCheckError(data.error);
      } else {
        setCheckError(null);
      }
    } catch {
      setCheckError("Gagal menghubungi server verifikasi.");
    } finally {
      setChecking(false);
    }
  }, [initialOrder.id, isWaiting, router, status, triggerConfetti]);

  useEffect(() => {
    if (!isWaiting) return;
    void runVerify();
    const pollMs = qrisConfig.gopayEnabled ? 8_000 : 12_000;
    const timer = setInterval(() => {
      void runVerify();
    }, pollMs);
    return () => clearInterval(timer);
  }, [isWaiting, qrisConfig.gopayEnabled, runVerify]);

  async function handleCancel() {
    if (!confirm("Batalkan pesanan QRIS ini?")) return;
    setCancelling(true);
    try {
      const res = await fetch("/api/qris/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: initialOrder.id, action: "cancel" }),
      });
      const data = (await res.json()) as { status?: string };
      setStatus(data.status || "Cancelled");
      router.refresh();
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-6">
      <div className="max-w-lg w-full oled-card p-6 md:p-8 shadow-2xl space-y-6">
        {/* Header Status */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-gray-400">
              Nomor Antrean
            </p>
            <p className="font-mono text-2xl font-extrabold text-green-400">
              #{initialOrder.id}
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
              isPaid
                ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                : isCancelled
                  ? "bg-red-500/20 text-red-300 border-red-500/40"
                  : "bg-amber-500/20 text-amber-300 border-amber-500/40"
            }`}
          >
            {status}
          </span>
        </div>

        {/* Live Polling Bar */}
        {isWaiting && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <span className="text-gray-200 font-medium">
                {checking
                  ? "Mengecek mutasi GoBiz..."
                  : qrisConfig.gopayEnabled
                    ? "Memantau mutasi GoBiz otomatis..."
                    : "Menunggu konfirmasi pembayaran kasir..."}
              </span>
            </div>
            <div className="font-mono font-bold text-amber-300 tabular-nums shrink-0">
              Batas: {formatCountdown(expiresAt - now)}
            </div>
          </div>
        )}

        {isWaiting && checkError && (
          <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs">
            <b>Info GoBiz:</b> {checkError}
          </div>
        )}

        {isCancelled ? (
          <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/30 text-center space-y-3">
            <h2 className="text-lg font-bold text-white">Pesanan Dibatalkan / Kedaluwarsa</h2>
            <p className="text-xs text-gray-300">
              Batas waktu pembayaran QRIS telah habis atau dibatalkan. Stok menu sudah dikembalikan.
            </p>
            <Link
              href="/"
              className="inline-block bg-green-500 text-black font-bold px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider hover:bg-green-400"
            >
              Pesan Ulang
            </Link>
          </div>
        ) : (
          <QrisDisplay
            total={initialOrder.total}
            config={qrisConfig}
            orderNumber={`#${initialOrder.id}`}
            isPaid={isPaid}
          />
        )}

        {/* Item Summary */}
        <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 space-y-2 text-xs">
          <div className="flex justify-between text-gray-400 pb-2 border-b border-white/10">
            <span>Catatan</span>
            <span className="text-white font-semibold text-right max-w-[200px]">
              {initialOrder.address}
            </span>
          </div>
          {(initialOrder.items ?? []).map((item) => (
            <div key={item.id} className="flex justify-between items-center text-gray-200">
              <span>
                {item.quantity}x {item.product_name}
              </span>
              <span className="font-mono">
                Rp {(item.product_price * item.quantity).toLocaleString("id-ID")}
              </span>
            </div>
          ))}
          {(() => {
            const itemsSubtotal = (initialOrder.items ?? []).reduce(
              (sum, i) => sum + i.product_price * i.quantity,
              0
            );
            const uniqueCode =
              initialOrder.unique_code && initialOrder.unique_code > 0
                ? initialOrder.unique_code
                : Math.max(0, initialOrder.total - itemsSubtotal);
            return (
              <>
                {uniqueCode > 0 && (
                  <div className="flex justify-between items-center text-amber-300 pt-2 border-t border-white/10">
                    <span>Kode Unik (Anti-Tabrakan)</span>
                    <span className="font-mono font-bold">+Rp {uniqueCode}</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-white font-bold pt-2 border-t border-white/10">
                  <span>Total Terkunci QRIS</span>
                  <span className="font-mono text-green-400">
                    Rp {initialOrder.total.toLocaleString("id-ID")}
                  </span>
                </div>
              </>
            );
          })()}
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          {isWaiting ? (
            <>
              <button
                type="button"
                onClick={() => void runVerify()}
                disabled={checking}
                className="flex-1 bg-green-500 hover:bg-green-400 text-black font-bold py-3 rounded-xl text-xs uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {checking ? "Mengecek..." : "Cek Status Pembayaran"}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={cancelling}
                className="px-4 py-3 rounded-xl border border-red-500/40 text-red-400 hover:bg-red-500/15 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                {cancelling ? "Membatalkan..." : "Batalkan"}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/dashboard"
                className="flex-1 text-center bg-green-500 hover:bg-green-400 text-black font-bold py-3 rounded-xl text-xs uppercase tracking-wider"
              >
                Lihat Riwayat Pesanan
              </Link>
              <Link
                href="/"
                className="px-5 py-3 text-center rounded-xl border border-white/15 text-gray-200 hover:border-green-500/60 text-xs font-bold uppercase tracking-wider"
              >
                Menu Utama
              </Link>
            </>
          )}
        </div>
      </div>

      <p className="mt-6 text-xs text-gray-400 uppercase tracking-widest">
        &copy; 2026 | WARKOP REBAHAN
      </p>
    </div>
  );
}
