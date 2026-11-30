"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { WarkopLogo } from "@/components/WarkopLogo";
import type { CartItem } from "@/lib/types";

export function CartClient({
  initialItems,
  isGuest = false,
}: {
  initialItems: CartItem[];
  isGuest?: boolean;
}) {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>(initialItems);
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("QRIS");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const grandTotal = items.reduce(
    (sum, item) => sum + item.product_price * item.quantity,
    0
  );

  async function handleUpdateQty(cartId: number, quantity: number) {
    if (quantity <= 0) return;
    setItems((prev) =>
      prev.map((i) => (i.id === cartId ? { ...i, quantity } : i))
    );
    await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cartId, quantity }),
    });
    router.refresh();
  }

  async function handleRemove(cartId: number) {
    if (!confirm("Remove item?")) return;
    setItems((prev) => prev.filter((i) => i.id !== cartId));
    await fetch(`/api/cart?id=${cartId}`, { method: "DELETE" });
    router.refresh();
  }

  async function handleClear() {
    if (!confirm("Clear entire cart?")) return;
    setItems([]);
    await fetch("/api/cart?action=clear", { method: "DELETE" });
    router.refresh();
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!address.trim() || !paymentMethod) {
      setError("Harap isi catatan pesanan dan pilih metode pembayaran.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, payment_method: paymentMethod }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memproses pesanan.");
        return;
      }
      router.push(`/checkout?order_id=${data.orderId}`);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col min-h-screen pb-10">
      <header className="sticky top-4 z-50 mx-4 md:mx-10 mt-4 nav-bar rounded-2xl px-6 py-4 flex justify-between items-center shadow-2xl">
        <WarkopLogo href="/" />
        <nav className="hidden md:flex gap-8 text-xs font-semibold uppercase tracking-wider text-gray-300">
          <Link href="/" className="hover:text-green-400 transition-colors py-1">
            Catalogue
          </Link>
          <Link
            href="/dashboard"
            className="hover:text-green-400 transition-colors py-1"
          >
            {isGuest ? "Orders" : "Account"}
          </Link>
          <Link
            href="/cart"
            className="text-green-400 border-b-2 border-green-500 py-1"
          >
            Cart
          </Link>
        </nav>
        {isGuest ? (
          <Link
            href="/"
            className="text-xs font-semibold uppercase bg-green-500/15 text-green-400 border border-green-500/30 px-4 py-2 rounded-xl hover:bg-green-500 hover:text-black transition-colors cursor-pointer"
          >
            Kembali ke Menu
          </Link>
        ) : (
          <a
            href="/api/auth/logout"
            className="text-xs font-semibold uppercase bg-red-600/15 text-red-400 border border-red-600/30 px-4 py-2 rounded-xl hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
          >
            Logout
          </a>
        )}
      </header>

      <div className="container mx-auto p-4 md:p-8 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="oled-card p-8 shadow-2xl">
              <h2 className="text-2xl font-heading font-bold mb-8 tracking-tight uppercase border-l-4 border-green-500 pl-4">
                Your <span className="text-green-500">Cart</span>
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-xs uppercase text-gray-400 border-b border-white/10">
                      <th className="pb-4">Product Details</th>
                      <th className="pb-4">Price</th>
                      <th className="pb-4 text-center">Qty</th>
                      <th className="pb-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {items.length > 0 ? (
                      items.map((row) => (
                        <tr key={row.id} className="group">
                          <td className="py-5 font-bold text-sm uppercase tracking-tight group-hover:text-green-400 transition-colors">
                            {row.product_name}
                          </td>
                          <td className="py-5 text-green-400 font-bold text-sm">
                            Rp {row.product_price.toLocaleString("id-ID")}
                          </td>
                          <td className="py-5">
                            <div className="flex items-center justify-center gap-2">
                              <input
                                type="number"
                                min={1}
                                value={row.quantity}
                                onChange={(e) =>
                                  handleUpdateQty(
                                    row.id,
                                    Math.max(1, Number(e.target.value) || 1)
                                  )
                                }
                                className="w-16 p-2 text-center rounded-lg text-xs font-bold field-input"
                              />
                            </div>
                          </td>
                          <td className="py-5 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemove(row.id)}
                              className="text-red-400 hover:text-white hover:bg-red-600 transition-colors text-xs font-semibold border border-red-500/30 px-3 py-1.5 rounded-lg cursor-pointer"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-16 text-center text-gray-400 text-sm"
                        >
                          Your cart is empty
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="mt-8 flex justify-between items-center pt-6 border-t border-white/10">
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-xs font-semibold text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                >
                  Clear All Items
                </button>
                <div className="text-right">
                  <p className="text-xs uppercase text-gray-400 font-semibold">
                    Grand Total
                  </p>
                  <p className="text-3xl font-bold text-green-400 tracking-tight">
                    Rp {grandTotal.toLocaleString("id-ID")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="oled-card p-8 sticky top-28 border-t-4 border-green-500">
              <h3 className="text-sm font-bold uppercase tracking-wider text-green-400 mb-6 flex items-center gap-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="w-4 h-4"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2"
                  />
                </svg>
                Order Summary
              </h3>

              {error ? (
                <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-medium">
                  {error}
                </div>
              ) : null}

              <form onSubmit={handlePlaceOrder} className="space-y-6">
                <div className="space-y-2">
                  <label
                    htmlFor="cart-notes"
                    className="text-xs uppercase text-gray-300 font-semibold"
                  >
                    Notes
                  </label>
                  <textarea
                    id="cart-notes"
                    rows={3}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Nama / No. Meja / Es / Panas / Pedes..."
                    className="w-full p-4 rounded-xl text-xs field-input"
                  />
                </div>

                <div className="space-y-3">
                  <span className="block text-xs uppercase text-gray-300 font-semibold">
                    Payment Method
                  </span>

                  {[
                    { value: "QRIS", label: "QRIS Dinamis (Otomatis)" },
                    { value: "E-Wallet", label: "Digital E-Wallet" },
                    { value: "COD", label: "Cash" },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className="flex items-center p-3.5 bg-white/[0.03] border border-white/10 rounded-xl cursor-pointer hover:border-green-500/60 transition-colors"
                    >
                      <input
                        type="radio"
                        name="payment_method"
                        value={opt.value}
                        checked={paymentMethod === opt.value}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="accent-green-500"
                        required
                      />
                      <span className="ml-3 text-xs font-semibold text-gray-200">
                        {opt.label}
                      </span>
                    </label>
                  ))}
                  {paymentMethod === "QRIS" && (
                    <p className="text-[11px] text-green-400/90 bg-green-500/10 border border-green-500/20 rounded-xl px-3 py-2">
                      QRIS otomatis mengunci nominal pesanan + kode unik acak (Rp 1–100) agar transaksi tidak tabrakan.
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting || items.length === 0}
                  className="w-full bg-green-500 text-black py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-green-400 transition-colors shadow-lg shadow-green-500/15 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Processing..." : "Finalize Order"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <footer className="text-center py-10 text-xs text-gray-400 mt-auto">
        &copy; 2026 | WARKOP REBAHAN
      </footer>
    </div>
  );
}
