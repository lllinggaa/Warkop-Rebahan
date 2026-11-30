"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { WarkopLogo } from "@/components/WarkopLogo";
import type { Order } from "@/lib/types";

export function AdminOrdersClient({
  initialOrders,
  monthlyData,
  storageMode = "cookie-fallback",
}: {
  initialOrders: Order[];
  monthlyData: { label: string; count: number }[];
  storageMode?: "postgres" | "mysql" | "redis" | "cookie-fallback";
}) {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [prevInitialOrders, setPrevInitialOrders] = useState(initialOrders);
  if (initialOrders !== prevInitialOrders) {
    setPrevInitialOrders(initialOrders);
    setOrders(initialOrders);
  }

  async function handleStatusUpdate(orderId: number, status: string) {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_id: orderId, status }),
    });
    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
      router.refresh();
    }
  }

  async function handleDelete(orderId: number) {
    if (!confirm("Delete this order?")) return;
    const res = await fetch(`/api/admin/orders?id=${orderId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      router.refresh();
    }
  }

  const maxCount = Math.max(1, ...monthlyData.map((d) => d.count));

  return (
    <div className="p-4 md:p-8 min-h-screen">
      <header className="max-w-7xl mx-auto nav-bar rounded-2xl px-4 md:px-7 py-3.5 mb-8 sticky top-3 z-50 shadow-2xl">
        <div className="flex justify-between items-center gap-4">
          <WarkopLogo href="/" suffix="ORDERS" />
          <nav className="hidden md:flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
            <Link
              href="/admin"
              className="px-3.5 py-2 rounded-xl text-gray-300 hover:text-green-400 hover:bg-white/5 transition-colors cursor-pointer"
            >
              Inventory
            </Link>
            <Link
              href="/admin/orders"
              className="px-3.5 py-2 rounded-xl bg-green-500/15 text-green-400 border border-green-500/30 transition-colors cursor-pointer"
            >
              Orders
            </Link>
            <Link
              href="/admin/qris"
              className="px-3.5 py-2 rounded-xl text-gray-300 hover:text-green-400 hover:bg-white/5 transition-colors cursor-pointer"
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
            className="bg-red-600/15 text-red-400 border border-red-600/30 px-3.5 py-2 rounded-xl text-xs font-bold uppercase hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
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
            className="shrink-0 px-3 py-1.5 rounded-lg bg-green-500/15 text-green-400 border border-green-500/30"
          >
            Orders
          </Link>
          <Link
            href="/admin/qris"
            className="shrink-0 px-3 py-1.5 rounded-lg bg-white/5 text-gray-300"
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

      <main className="max-w-7xl mx-auto space-y-10">
        {storageMode === "cookie-fallback" ? (
          <div className="p-4 bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs leading-relaxed rounded-xl">
            <strong className="uppercase tracking-wider text-amber-300">
              Mode Fallback (Tanpa Database Bersama):
            </strong>{" "}
            Order dari perangkat pembeli lain membutuhkan database bersama (
            <code className="text-white">MYSQL_URL</code> atau{" "}
            <code className="text-white">UPSTASH_REDIS_REST_URL</code> /{" "}
            <code className="text-white">KV_REST_API_URL</code>) di Vercel
            Environment Variables agar tampil lintas perangkat.
          </div>
        ) : null}

        <div className="oled-card p-8">
          <h2 className="text-xl font-heading font-bold mb-1">
            Sales Analytics
          </h2>
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-8">
            Monthly Order Volume
          </p>
          <div className="h-[220px] flex items-end gap-4 pt-6 border-b border-white/10 pb-4">
            {monthlyData.map((item) => {
              const pct = Math.max(10, Math.round((item.count / maxCount) * 100));
              return (
                <div
                  key={item.label}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                >
                  <span className="text-xs font-bold text-green-400">
                    {item.count}
                  </span>
                  <div
                    style={{ height: `${pct}%` }}
                    className="w-full max-w-[64px] bg-green-500/80 rounded-t-xl border border-green-400/50 transition-all"
                  />
                  <span className="text-xs text-gray-300">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="oled-card p-8">
          <div className="mb-8">
            <h2 className="text-xl font-heading font-bold">
              Recent Transactions
            </h2>
            <p className="text-xs text-gray-400 uppercase tracking-wider mt-1">
              Customer Order History
            </p>
          </div>

          <div className="overflow-x-auto bg-white/[0.02] rounded-2xl">
            <table className="min-w-full text-left">
              <thead>
                <tr className="border-b border-white/10 text-xs font-bold uppercase tracking-wider text-gray-400">
                  <th className="px-6 py-4">ID</th>
                  <th className="px-6 py-4">Products</th>
                  <th className="px-6 py-4">Total Amount</th>
                  <th className="px-6 py-4">Notes</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-white/5">
                {orders.length > 0 ? (
                  orders.map((order) => {
                    const productsList = (order.items ?? [])
                      .map((i) => i.product_name)
                      .join(", ");
                    return (
                      <OrderRow
                        key={order.id}
                        order={order}
                        productsList={productsList}
                        onUpdate={handleStatusUpdate}
                        onDelete={handleDelete}
                      />
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="text-center py-10 text-gray-400 text-sm"
                    >
                      No Transactions Found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <footer className="text-center py-10 text-xs text-gray-400">
        &copy; 2026 | WARKOP REBAHAN
      </footer>
    </div>
  );
}

function OrderRow({
  order,
  productsList,
  onUpdate,
  onDelete,
}: {
  order: Order;
  productsList: string;
  onUpdate: (id: number, status: string) => void;
  onDelete: (id: number) => void;
}) {
  const [status, setStatus] = useState(order.status);
  const [prevServerStatus, setPrevServerStatus] = useState(order.status);
  if (order.status !== prevServerStatus) {
    setPrevServerStatus(order.status);
    setStatus(order.status);
  }

  return (
    <tr className="hover:bg-white/[0.03] transition-colors">
      <td className="px-6 py-4 font-mono text-xs text-green-400">#{order.id}</td>
      <td className="px-6 py-4 font-semibold text-white">
        {productsList || "-"}
      </td>
      <td className="px-6 py-4 text-green-400 font-bold">
        Rp {order.total.toLocaleString("id-ID")}
      </td>
      <td className="px-6 py-4 text-xs text-gray-300 max-w-xs truncate">
        {order.address}
      </td>
      <td className="px-6 py-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdate(order.id, status);
          }}
          className="flex gap-2"
        >
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="text-xs px-2 py-1 rounded bg-black/50 border border-white/15 text-white"
          >
            <option value="Pending">Pending</option>
            <option value="Menunggu QRIS">Menunggu QRIS</option>
            <option value="Paid">Paid</option>
            <option value="Ready To Pickup">Ready To Pickup</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <button
            type="submit"
            aria-label={`Save order #${order.id}`}
            className="bg-green-500 text-black p-1.5 rounded hover:bg-green-400 transition-colors cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </button>
        </form>
      </td>
      <td className="px-6 py-4 text-right">
        <button
          type="button"
          onClick={() => onDelete(order.id)}
          className="text-xs font-bold text-red-400 hover:text-red-300 uppercase tracking-wider cursor-pointer"
        >
          Delete
        </button>
      </td>
    </tr>
  );
}
