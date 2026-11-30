"use client";

import React, { useState } from "react";
import Link from "next/link";
import { WarkopLogo } from "@/components/WarkopLogo";
import { QrisDisplay } from "@/components/QrisDisplay";
import { decodeQrisImage, extractQrisInfo, isValidQrisPayload } from "@/lib/qris";
import type { StoreSettings } from "@/lib/types";

type TestState = { status: "idle" | "loading" | "ok" | "error"; message?: string };

export function AdminQrisSettingsClient({
  initialSettings,
}: {
  initialSettings: StoreSettings;
}) {
  const [form, setForm] = useState<StoreSettings>(initialSettings);
  const [decoding, setDecoding] = useState(false);
  const [decodeError, setDecodeError] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [test, setTest] = useState<TestState>({ status: "idle" });

  const patch = (p: Partial<StoreSettings>) => {
    setForm((prev) => ({ ...prev, ...p }));
    setSaveMessage(null);
  };

  async function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setDecodeError(null);
    if (file.size > 8 * 1024 * 1024) {
      setDecodeError("Ukuran foto terlalu besar. Maksimal 8 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => patch({ qrisImage: reader.result as string });
    reader.readAsDataURL(file);

    setDecoding(true);
    try {
      const payload = await decodeQrisImage(file);
      const info = extractQrisInfo(payload);
      patch({
        qrisStaticString: payload,
        merchantName: info.merchantName || form.merchantName,
        qrisNmid: info.nmid || form.qrisNmid,
      });
    } catch (err) {
      setDecodeError(err instanceof Error ? err.message : "Gagal membaca QR.");
    } finally {
      setDecoding(false);
    }
  }

  function applyManual() {
    const clean = manual.replace(/[\r\n\t]+/g, "").trim();
    if (!isValidQrisPayload(clean)) {
      setManualError("Payload tidak valid. Harus diawali 000201 dan punya CRC 6304.");
      return;
    }
    const info = extractQrisInfo(clean);
    patch({
      qrisStaticString: clean,
      merchantName: info.merchantName || form.merchantName,
      qrisNmid: info.nmid || form.qrisNmid,
    });
    setManual("");
    setManualError(null);
  }

  function clearQris() {
    patch({
      qrisImage: null,
      qrisStaticString: null,
      qrisNmid: "",
      merchantName: "Warkop Rebahan",
    });
    setDecodeError(null);
  }

  async function runTest() {
    if (!form.gopayEnabled) return;
    setTest({ status: "loading" });
    try {
      const res = await fetch("/api/gopay/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.gopayEmail,
          password: form.gopayPassword,
          token: form.gopayToken,
          merchantId: form.gopayMerchantId,
          force: Boolean(form.gopayEmail && form.gopayPassword && !form.gopayToken),
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        token?: string;
        merchantName?: string;
        merchantId?: string;
        reused?: boolean;
        source?: "token" | "password";
        error?: string;
      };
      if (data.ok) {
        patch({
          ...(data.token ? { gopayToken: data.token } : {}),
          ...(data.merchantId ? { gopayMerchantId: data.merchantId } : {}),
          ...(data.merchantName && !form.merchantName ? { merchantName: data.merchantName } : {}),
        });
        setTest({
          status: "ok",
          message: `${data.merchantName ?? "Merchant"} (${data.merchantId ?? "-"}) · ${
            data.source === "password"
              ? "Login GoBiz berhasil, token tersimpan!"
              : data.reused
                ? "Token aktif, koneksi tersambung"
                : "Token valid & tersimpan"
          }`,
        });
      } else {
        setTest({ status: "error", message: data.error ?? "Login GoBiz gagal." });
      }
    } catch {
      setTest({ status: "error", message: "Tidak bisa menghubungi server." });
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        if (!form.gopayEnabled) {
          await fetch("/api/gopay/disconnect", { method: "POST" }).catch(() => {});
          setTest({ status: "idle" });
        }
        setSaveMessage("Pengaturan QRIS & GoPay Merchant berhasil disimpan!");
      } else {
        const d = (await res.json()) as { error?: string };
        setSaveMessage(d.error || "Gagal menyimpan pengaturan.");
      }
    } finally {
      setSaving(false);
    }
  }

  const hasQris = Boolean(form.qrisStaticString);
  const info = hasQris ? extractQrisInfo(form.qrisStaticString!) : null;

  return (
    <div className="p-4 md:p-6 min-h-screen">
      <header className="max-w-7xl mx-auto nav-bar rounded-2xl px-4 md:px-7 py-3.5 mb-8 sticky top-3 z-50 shadow-2xl">
        <div className="flex justify-between items-center gap-4">
          <WarkopLogo href="/" />
          <nav className="hidden md:flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
            <Link
              href="/admin"
              className="px-3.5 py-2 rounded-xl text-gray-300 hover:text-green-400 hover:bg-white/5 transition-colors cursor-pointer"
            >
              Inventory
            </Link>
            <Link
              href="/admin/orders"
              className="px-3.5 py-2 rounded-xl text-gray-300 hover:text-green-400 hover:bg-white/5 transition-colors cursor-pointer"
            >
              Orders
            </Link>
            <Link
              href="/admin/qris"
              className="px-3.5 py-2 rounded-xl bg-green-500/15 text-green-400 border border-green-500/30 transition-colors cursor-pointer"
            >
              QRIS & GoPay
            </Link>
            <Link
              href="/"
              className="px-3.5 py-2 rounded-xl text-gray-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              View Site
            </Link>
          </nav>
          <a
            href="/api/auth/logout"
            className="bg-red-500/15 text-red-400 border border-red-500/30 px-3.5 py-2 rounded-xl text-xs font-bold uppercase hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
          >
            Logout
          </a>
        </div>
        <nav className="flex md:hidden items-center gap-2 overflow-x-auto pt-3 mt-3 border-t border-white/10 text-[11px] font-bold uppercase tracking-wider">
          <Link
            href="/admin"
            className="shrink-0 px-3 py-1.5 rounded-lg bg-white/5 text-gray-300"
          >
            Inventory
          </Link>
          <Link
            href="/admin/orders"
            className="shrink-0 px-3 py-1.5 rounded-lg bg-white/5 text-gray-300"
          >
            Orders
          </Link>
          <Link
            href="/admin/qris"
            className="shrink-0 px-3 py-1.5 rounded-lg bg-green-500/15 text-green-400 border border-green-500/30"
          >
            QRIS & GoPay
          </Link>
          <Link
            href="/"
            className="shrink-0 px-3 py-1.5 rounded-lg bg-white/5 text-gray-300"
          >
            Store
          </Link>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form onSubmit={handleSave} className="lg:col-span-7 space-y-6">
          {saveMessage && (
            <div className="p-4 rounded-xl bg-green-500/15 border border-green-500/30 text-green-300 text-xs font-semibold">
              {saveMessage}
            </div>
          )}

          {/* Section 1: QRIS Static Upload / Payload */}
          <section className="oled-card p-6 md:p-8 space-y-5 border-t-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-green-400">
                  Sumber QRIS Toko (Dinamis EMVCo)
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  Upload foto QRIS statis atau tempel payload string QRIS. Nominal tagihan akan otomatis dikunci ke dalam QR pembeli.
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold uppercase ${
                  hasQris
                    ? "bg-green-500/20 text-green-400"
                    : "bg-white/10 text-gray-400"
                }`}
              >
                {hasQris ? "Terbaca" : "Belum Ada"}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <div className="w-36 h-36 shrink-0 rounded-xl bg-black/50 border border-white/15 flex items-center justify-center overflow-hidden">
                {form.qrisImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.qrisImage}
                    alt="Foto QRIS Statis"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-[11px] text-gray-500 text-center px-3">
                    Belum ada foto QRIS
                  </span>
                )}
              </div>

              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-2 bg-green-500 hover:bg-green-400 text-black font-bold px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-colors">
                    {decoding ? "Membaca QR..." : "Unggah Foto QRIS"}
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handlePhoto}
                      className="hidden"
                    />
                  </label>
                  {(form.qrisImage || hasQris) && (
                    <button
                      type="button"
                      onClick={clearQris}
                      className="px-3.5 py-2.5 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/15 text-xs font-bold uppercase cursor-pointer"
                    >
                      Hapus QRIS
                    </button>
                  )}
                </div>

                {decodeError && (
                  <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                    {decodeError}
                  </p>
                )}

                {hasQris && (
                  <div className="text-xs text-green-300 bg-green-500/10 border border-green-500/30 rounded-lg px-3 py-2">
                    <p className="font-bold">QRIS valid terbaca!</p>
                    <p className="text-gray-300 mt-0.5 font-mono text-[11px]">
                      {info?.merchantName || form.merchantName} · {info?.nmid || form.qrisNmid || "NMID"}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-gray-400 font-semibold mb-1">
                      Nama Merchant QRIS
                    </label>
                    <input
                      type="text"
                      value={form.merchantName}
                      onChange={(e) => patch({ merchantName: e.target.value })}
                      className="w-full p-2.5 rounded-xl text-xs field-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-gray-400 font-semibold mb-1">
                      NMID QRIS
                    </label>
                    <input
                      type="text"
                      value={form.qrisNmid}
                      onChange={(e) => patch({ qrisNmid: e.target.value })}
                      placeholder="ID102..."
                      className="w-full p-2.5 rounded-xl text-xs font-mono field-input"
                    />
                  </div>
                </div>
              </div>
            </div>

            <details className="border-t border-white/10 pt-3">
              <summary className="cursor-pointer text-xs text-gray-400 hover:text-green-400 select-none">
                Foto buram? Tempel payload string QRIS manual
              </summary>
              <div className="mt-3 space-y-2">
                <textarea
                  rows={3}
                  value={manual}
                  onChange={(e) => setManual(e.target.value)}
                  placeholder="00020101021126..."
                  className="w-full p-3 rounded-xl text-xs font-mono field-input"
                />
                {manualError && <p className="text-xs text-red-400">{manualError}</p>}
                <button
                  type="button"
                  onClick={applyManual}
                  className="px-4 py-2 rounded-lg bg-white/10 hover:bg-green-500 hover:text-black text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
                >
                  Terapkan Payload
                </button>
              </div>
            </details>
          </section>

          {/* Section 2: GoPay Merchant / GoBiz Auto Mutation Check */}
          <section className="oled-card p-6 md:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-green-400">
                GoPay Merchant / GoBiz — Cek Mutasi Otomatis
              </h2>
              <span
                className={`font-mono text-[10px] uppercase font-bold ${
                  form.gopayEnabled ? "text-green-400" : "text-gray-500"
                }`}
              >
                {form.gopayEnabled ? "Aktif" : "Nonaktif"}
              </span>
            </div>

            <label className="flex items-start gap-3 cursor-pointer select-none p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <input
                type="checkbox"
                checked={form.gopayEnabled}
                onChange={(e) => patch({ gopayEnabled: e.target.checked })}
                className="mt-0.5 w-4 h-4 accent-green-500"
              />
              <span className="text-xs text-gray-300 leading-relaxed">
                <strong className="text-white">Aktifkan cek mutasi QRIS otomatis</strong> — setiap
                pembeli memilih QRIS, sistem mengecek mutasi GoBiz setiap 8 detik dan otomatis
                menandai pesanan <b>Paid</b> saat nominal cocok.
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-gray-400 font-semibold mb-1">
                  Email GoBiz / GoPay Merchant
                </label>
                <input
                  type="email"
                  disabled={!form.gopayEnabled}
                  value={form.gopayEmail}
                  onChange={(e) => patch({ gopayEmail: e.target.value })}
                  placeholder="merchant@email.com"
                  className="w-full p-3 rounded-xl text-xs field-input disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-gray-400 font-semibold mb-1">
                  Password GoBiz
                </label>
                <input
                  type="password"
                  disabled={!form.gopayEnabled}
                  value={form.gopayPassword}
                  onChange={(e) => patch({ gopayPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full p-3 rounded-xl text-xs field-input disabled:opacity-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-gray-400 font-semibold mb-1">
                  Bearer Token Langsung (Opsional jika cloud IP kena 403)
                </label>
                <input
                  type="password"
                  disabled={!form.gopayEnabled}
                  value={form.gopayToken}
                  onChange={(e) => patch({ gopayToken: e.target.value })}
                  placeholder="eyJ..."
                  className="w-full p-3 rounded-xl text-xs font-mono field-input disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-gray-400 font-semibold mb-1">
                  Merchant ID (Otomatis / Opsional)
                </label>
                <input
                  type="text"
                  disabled={!form.gopayEnabled}
                  value={form.gopayMerchantId}
                  onChange={(e) => patch({ gopayMerchantId: e.target.value })}
                  placeholder="Terisi otomatis setelah tes koneksi"
                  className="w-full p-3 rounded-xl text-xs font-mono field-input disabled:opacity-50"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={runTest}
                disabled={
                  !form.gopayEnabled ||
                  (!(form.gopayEmail && form.gopayPassword) && !form.gopayToken) ||
                  test.status === "loading"
                }
                className="px-4 py-2.5 rounded-xl border border-green-500/40 text-green-400 hover:bg-green-500 hover:text-black text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-40 transition-colors"
              >
                {test.status === "loading"
                  ? "Menghubungkan..."
                  : form.gopayToken
                    ? "Tes / Segarkan Koneksi GoBiz"
                    : "Login & Dapatkan Token"}
              </button>

              {test.status === "ok" && (
                <span className="text-xs text-green-400">{test.message}</span>
              )}
              {test.status === "error" && (
                <span className="text-xs text-red-400">{test.message}</span>
              )}
            </div>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-green-500 hover:bg-green-400 text-black font-bold py-3.5 rounded-xl text-xs uppercase tracking-wider cursor-pointer disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Simpan Pengaturan QRIS & GoPay"}
          </button>
        </form>

        {/* Right: Live Dynamic QRIS Preview */}
        <div className="lg:col-span-5">
          <div className="oled-card p-6 sticky top-28 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-green-400 text-center">
              Preview QRIS Dinamis (Contoh Rp 15.000)
            </h3>
            <QrisDisplay
              total={15000}
              config={{
                qrisStaticString: form.qrisStaticString,
                merchantName: form.merchantName,
                qrisNmid: form.qrisNmid,
                gopayEnabled: form.gopayEnabled,
              }}
              orderNumber="PREVIEW"
            />
          </div>
        </div>
      </main>
    </div>
  );
}
