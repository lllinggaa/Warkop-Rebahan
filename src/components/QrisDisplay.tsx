"use client";

import React, { useEffect, useState } from "react";
import { buildDynamicQris } from "@/lib/qris";
import type { PublicQrisConfig } from "@/lib/types";

interface QrisDisplayProps {
  total: number;
  config: PublicQrisConfig;
  orderNumber?: string;
  isPaid?: boolean;
  hideAmountCard?: boolean;
}

/**
 * Menampilkan QRIS Dinamis EMVCo (payload statis + tag 54 nominal + CRC16).
 * Diporting dari hariq21/web-kasir QrisDisplay.tsx.
 */
export function QrisDisplay({
  total,
  config,
  orderNumber,
  isPaid = false,
  hideAmountCard = false,
}: QrisDisplayProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hasSource = Boolean(config.qrisStaticString);

  useEffect(() => {
    if (!config.qrisStaticString || total <= 0) return;

    let cancelled = false;
    (async () => {
      try {
        const QRCode = (await import("qrcode")).default;
        const payload = buildDynamicQris(config.qrisStaticString!, total);
        const url = await QRCode.toDataURL(payload, {
          errorCorrectionLevel: "M",
          margin: 1,
          width: 560,
          color: { dark: "#111827", light: "#FFFFFF" },
        });
        if (!cancelled) {
          setDataUrl(url);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setDataUrl(null);
          setError(e instanceof Error ? e.message : "Gagal membuat QRIS dinamis.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [config.qrisStaticString, total]);

  const loading = hasSource && total > 0 && !dataUrl && !error;
  const placeholder = !hasSource
    ? "QRIS belum diatur Admin di menu /admin/qris."
    : error;

  return (
    <div className="w-full max-w-sm mx-auto">
      <div
        className={`bg-white text-zinc-900 rounded-2xl overflow-hidden border-2 transition-all duration-300 shadow-xl ${
          isPaid ? "border-emerald-500" : "border-white/20"
        }`}
      >
        {/* Header Kartu QRIS */}
        <div
          className={`flex items-center justify-between px-4 h-11 text-white transition-colors duration-300 ${
            isPaid ? "bg-emerald-600" : "bg-zinc-900"
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`font-mono font-bold text-[11px] px-1.5 py-0.5 rounded tracking-widest ${
                isPaid ? "bg-white text-emerald-700" : "bg-green-500 text-black"
              }`}
            >
              QRIS
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em]">
              {isPaid ? "Lunas Terverifikasi" : "Dinamis"}
            </span>
          </div>
          <span className="font-mono text-[10px] text-white/80">GPN · BI</span>
        </div>

        {/* Merchant Info */}
        <div
          className={`px-4 py-2.5 text-center border-b transition-colors ${
            isPaid ? "bg-emerald-50 border-emerald-200" : "bg-zinc-50 border-zinc-200"
          }`}
        >
          <h3 className="text-[13px] font-bold uppercase tracking-wide text-zinc-900 truncate">
            {config.merchantName || "Warkop Rebahan"}
          </h3>
          <p className="font-mono text-[11px] text-zinc-500">
            {config.qrisNmid ? `NMID ${config.qrisNmid}` : "QRIS Merchant"}
            {orderNumber ? ` · ${orderNumber}` : ""}
          </p>
        </div>

        {/* Area Kode QR */}
        <div className="p-4 flex flex-col items-center">
          <div className="relative w-full max-w-[260px] aspect-square bg-white border border-zinc-200 rounded-xl flex items-center justify-center overflow-hidden shadow-inner">
            {loading ? (
              <div className="h-7 w-7 rounded-full border-2 border-zinc-300 border-t-zinc-900 animate-spin" />
            ) : placeholder ? (
              <div className="px-5 text-center text-xs text-zinc-500">
                <p>{placeholder}</p>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={dataUrl!}
                alt="QRIS Dinamis"
                className={`w-full h-full object-contain p-2 transition-all duration-500 ${
                  isPaid ? "blur-[7px] opacity-30 scale-95" : ""
                }`}
              />
            )}

            {/* Overlay Status Lunas */}
            {isPaid && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-4 bg-white/80 backdrop-blur-[3px] select-none">
                <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg ring-8 ring-emerald-100">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-9 h-9"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="3"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <h4 className="mt-3 font-extrabold text-lg tracking-wider text-emerald-700 uppercase">
                  BERHASIL DIBAYAR
                </h4>
                <p className="mt-0.5 font-mono text-sm font-bold text-zinc-900 tabular-nums">
                  Rp {total.toLocaleString("id-ID")}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-semibold border border-emerald-300">
                  {config.gopayEnabled ? "Mutasi GoBiz Otomatis" : "Pembayaran Dikonfirmasi"}
                </span>
              </div>
            )}
          </div>

          {!hideAmountCard && (
            <div
              className={`w-full mt-4 border rounded-xl px-4 py-3 text-center transition-colors ${
                isPaid
                  ? "border-emerald-500 bg-emerald-50"
                  : "border-zinc-900 bg-zinc-50"
              }`}
            >
              <p
                className={`text-[10px] uppercase tracking-[0.18em] font-semibold ${
                  isPaid ? "text-emerald-700" : "text-zinc-500"
                }`}
              >
                {isPaid ? "Total Terbayar" : "Total Tagihan"}
              </p>
              <p
                className={`mt-1 font-mono text-2xl leading-none font-bold tabular-nums ${
                  isPaid ? "text-emerald-600" : "text-zinc-900"
                }`}
              >
                Rp {total.toLocaleString("id-ID")}
              </p>
              <p
                className={`mt-1.5 text-[11px] font-medium ${
                  isPaid ? "text-emerald-700" : "text-zinc-500"
                }`}
              >
                {isPaid
                  ? "Pembayaran telah diterima secara otomatis"
                  : "Nominal terkunci di QR — tinggal scan & bayar."}
              </p>
            </div>
          )}
        </div>

        <div
          className={`px-4 py-2.5 border-t text-center text-[10px] ${
            isPaid
              ? "bg-emerald-50 border-emerald-200 text-emerald-800 font-medium"
              : "bg-zinc-50 border-zinc-200 text-zinc-500"
          }`}
        >
          {isPaid
            ? "Pesanan otomatis diteruskan ke dapur — duduk santai aja!"
            : "Scan pakai GoPay, OVO, DANA, ShopeePay, atau m-Banking."}
        </div>
      </div>
    </div>
  );
}
