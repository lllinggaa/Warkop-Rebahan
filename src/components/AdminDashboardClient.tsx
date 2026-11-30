"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { WarkopLogo } from "@/components/WarkopLogo";
import type { Order, Product } from "@/lib/types";

export function AdminDashboardClient({
  initialProducts,
  initialOrders,
  storageMode = "cookie-fallback",
}: {
  initialProducts: Product[];
  initialOrders: Order[];
  storageMode?: "postgres" | "mysql" | "redis" | "cookie-fallback";
}) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [prevInitial, setPrevInitial] = useState({
    products: initialProducts,
    orders: initialOrders,
  });
  if (
    initialProducts !== prevInitial.products ||
    initialOrders !== prevInitial.orders
  ) {
    setPrevInitial({ products: initialProducts, orders: initialOrders });
    setProducts(initialProducts);
    setOrders(initialOrders);
  }
  const [message, setMessage] = useState("");

  // New product form state
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [image, setImage] = useState<File | null>(null);

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    const fd = new FormData();
    fd.append("product_name", name);
    fd.append("category", category);
    fd.append("description", description);
    fd.append("price", price);
    fd.append("stock", stock);
    if (image) fd.append("image", image);

    const res = await fetch("/api/admin/products", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok && data.product) {
      setProducts((prev) => [data.product, ...prev]);
      setName("");
      setCategory("");
      setDescription("");
      setPrice("");
      setStock("");
      setImage(null);
      setMessage("Product added!");
      router.refresh();
    } else {
      alert(data.error || "Gagal menambah produk.");
    }
  }

  async function handleUpdateProduct(
    productId: number,
    nextCategory: string,
    nextPrice: number,
    nextStock: number
  ) {
    const res = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: productId,
        category: nextCategory,
        price: nextPrice,
        stock: nextStock,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? { ...p, category: nextCategory, price: nextPrice, stock: nextStock }
            : p
        )
      );
      setMessage(data.message || "Product updated!");
      router.refresh();
    }
  }

  async function handleDeleteProduct(productId: number) {
    if (!confirm("Delete?")) return;
    const res = await fetch(`/api/admin/products?id=${productId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setMessage("Product deleted!");
      router.refresh();
    }
  }

  async function handleUpdateOrderStatus(orderId: number, status: string) {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_id: orderId, status }),
    });
    const data = await res.json();
    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
      setMessage(data.message || `Order #${orderId} updated to ${status}!`);
      router.refresh();
    }
  }

  return (
    <div className="p-4 md:p-6 min-h-screen">
      <header className="max-w-7xl mx-auto flex justify-between items-center px-8 py-4 nav-bar mb-10 sticky top-4 z-50 rounded-2xl shadow-2xl">
        <WarkopLogo href="/" suffix="Admin" />
        <nav className="hidden md:flex gap-8 text-xs font-semibold uppercase tracking-wider text-gray-300">
          <a href="#inventory" className="hover:text-green-400 transition-colors">
            Inventory
          </a>
          <a href="#orders" className="hover:text-green-400 transition-colors">
            Orders
          </a>
          <Link
            href="/admin/orders"
            className="hover:text-green-400 transition-colors"
          >
            Analytics
          </Link>
          <Link
            href="/admin/qris"
            className="hover:text-green-400 transition-colors"
          >
            QRIS & GoPay
          </Link>
          <Link href="/" className="hover:text-green-400 transition-colors">
            View Site
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/qris"
            className="md:hidden bg-green-500/15 text-green-400 border border-green-500/30 px-3 py-2 rounded-xl text-xs font-bold uppercase hover:bg-green-500 hover:text-black transition-colors"
          >
            QRIS
          </Link>
          <a
            href="/api/auth/logout"
            className="bg-red-500/15 text-red-400 border border-red-500/30 px-4 py-2 rounded-xl text-xs font-bold uppercase hover:bg-red-500 hover:text-white transition-colors"
          >
            Logout
          </a>
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4">
          <div className="oled-card p-8 sticky top-28 border-t-4 border-green-500 shadow-xl">
            <h2 className="text-xs font-bold uppercase tracking-wider text-green-400 mb-6 flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M12 4v16m8-8H4"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Add New Product
            </h2>
            <form onSubmit={handleCreateProduct} className="space-y-4">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Product Name"
                required
                className="w-full p-3.5 rounded-xl text-xs field-input"
              />

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
                className="w-full p-3.5 rounded-xl text-xs field-input cursor-pointer bg-[#05070a]"
              >
                <option value="" disabled className="bg-[#05070a]">
                  Pilih Kategori Produk
                </option>
                <option value="Minuman" className="bg-[#05070a]">
                  Minuman
                </option>
                <option value="MakananBerat" className="bg-[#05070a]">
                  Makanan Berat
                </option>
                <option value="MiInstan" className="bg-[#05070a]">
                  Mie Instan
                </option>
              </select>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description..."
                rows={3}
                required
                className="w-full p-3.5 rounded-xl text-xs resize-none field-input"
              />
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="number"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Price (x1000)"
                  required
                  className="w-full p-3.5 rounded-xl text-xs field-input"
                />
                <input
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  placeholder="Stock Qty"
                  required
                  className="w-full p-3.5 rounded-xl text-xs field-input"
                />
              </div>
              <div className="p-4 bg-white/5 border border-dashed border-white/15 rounded-xl">
                <label className="text-xs text-gray-300 font-semibold block mb-2">
                  Product Image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImage(e.target.files?.[0] ?? null)}
                  className="w-full text-xs text-gray-300 file:mr-4 file:py-1.5 file:px-3 file:rounded file:bg-green-500/20 file:text-green-400 file:border-0 cursor-pointer"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-green-500 hover:bg-green-400 text-black font-bold py-3.5 rounded-xl text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Publish Product
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-10">
          {storageMode === "cookie-fallback" ? (
            <div className="p-4 bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs leading-relaxed rounded-xl">
              <strong className="uppercase tracking-wider text-amber-300">
                Mode Fallback (Tanpa Database Bersama):
              </strong>{" "}
              Saat ini Vercel belum terhubung ke database bersama. Order dari
              perangkat/browser pembeli lain tidak akan masuk ke daftar Admin
              sampai <code className="text-white">MYSQL_URL</code> atau{" "}
              <code className="text-white">UPSTASH_REDIS_REST_URL</code> (
              <code className="text-white">KV_REST_API_URL</code>) ditambahkan
              di Vercel Environment Variables.
            </div>
          ) : null}

          {message ? (
            <div className="p-4 bg-green-500/15 border border-green-500/30 text-green-300 text-xs font-medium rounded-xl">
              {message}
            </div>
          ) : null}

          <section id="inventory" className="oled-card p-8 shadow-xl">
            <h2 className="text-sm font-bold uppercase tracking-wider mb-8 flex items-center gap-2 text-green-400">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              Inventory Management
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {products.map((row) => (
                <ProductRowCard
                  key={row.id}
                  product={row}
                  onUpdate={handleUpdateProduct}
                  onDelete={handleDeleteProduct}
                />
              ))}
            </div>
          </section>

          <section id="orders" className="oled-card p-8 shadow-xl">
            <h2 className="text-sm font-bold uppercase tracking-wider mb-8 flex items-center gap-2 text-green-400">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              Live Orders
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-gray-400 border-b border-white/10 uppercase tracking-wider font-bold">
                    <th className="pb-4 px-2">Order ID</th>
                    <th className="pb-4">Customer ID</th>
                    <th className="pb-4">Total</th>
                    <th className="pb-4">Status</th>
                    <th className="pb-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {orders.map((order) => (
                    <OrderStatusRow
                      key={order.id}
                      order={order}
                      onUpdate={handleUpdateOrderStatus}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      <footer className="py-14 text-center text-gray-400 text-xs">
        &copy; 2026 | WARKOP REBAHAN
      </footer>
    </div>
  );
}

function ProductRowCard({
  product,
  onUpdate,
  onDelete,
}: {
  product: Product;
  onUpdate: (id: number, cat: string, price: number, stock: number) => void;
  onDelete: (id: number) => void;
}) {
  const [cat, setCat] = useState(product.category || "Minuman");
  const [price, setPrice] = useState(String(product.price));
  const [stock, setStock] = useState(String(product.stock));

  return (
    <div className="bg-black/40 border border-white/10 p-4 rounded-2xl flex flex-col gap-4">
      <div className="flex gap-4">
        <img
          src={product.image}
          alt={product.name}
          className="w-20 h-20 object-cover rounded-xl border border-white/10 shrink-0"
        />
        <div className="flex-1 min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider text-green-400">
            {product.category || "Menu"}
          </span>
          <h3 className="text-sm font-bold text-white truncate">
            {product.name}
          </h3>
          <p className="text-xs text-gray-400 line-clamp-1 mt-1">
            {product.description}
          </p>
          <div className="flex gap-2 mt-3">
            <button
              type="button"
              onClick={() => onDelete(product.id)}
              aria-label={`Delete ${product.name}`}
              className="text-red-400 hover:text-red-300 transition-colors cursor-pointer"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onUpdate(product.id, cat, Number(price), Number(stock));
        }}
        className="flex flex-col gap-2 border-t border-white/10 pt-3"
      >
        <select
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          className="w-full p-2 text-xs rounded-lg cursor-pointer field-input bg-[#05070a]"
        >
          <option value="Minuman" className="bg-[#05070a]">
            Minuman
          </option>
          <option value="MakananBerat" className="bg-[#05070a]">
            Makanan Berat
          </option>
          <option value="MiInstan" className="bg-[#05070a]">
            Mie Instan
          </option>
        </select>
        <div className="flex items-end gap-2">
          <input
            type="number"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="flex-1 min-w-0 p-2 text-xs rounded-lg field-input"
          />
          <input
            type="number"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            className="flex-1 min-w-0 p-2 text-xs rounded-lg field-input"
          />
          <button
            type="submit"
            aria-label={`Save ${product.name}`}
            className="bg-green-500/20 text-green-400 p-2 rounded-lg hover:bg-green-500 hover:text-black transition-colors cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                d="M5 13l4 4L19 7"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
}

function OrderStatusRow({
  order,
  onUpdate,
}: {
  order: Order;
  onUpdate: (orderId: number, status: string) => void;
}) {
  const [status, setStatus] = useState(order.status);
  const [prevServerStatus, setPrevServerStatus] = useState(order.status);
  if (order.status !== prevServerStatus) {
    setPrevServerStatus(order.status);
    setStatus(order.status);
  }

  return (
    <tr className="hover:bg-white/[0.02] transition-colors">
      <td className="py-4 px-2 font-mono text-green-400">#{order.id}</td>
      <td className="py-4 text-gray-300">{order.user_id}</td>
      <td className="py-4 font-bold text-white">
        Rp {order.total.toLocaleString("id-ID")}
      </td>
      <td className="py-4">
        <span
          className={`px-2.5 py-1 rounded text-xs font-bold uppercase ${
            order.status === "Ready To Pickup" ||
            order.status === "Completed" ||
            order.status === "Paid"
              ? "bg-green-500/15 text-green-400"
              : order.status === "Cancelled"
                ? "bg-red-500/15 text-red-400"
                : "bg-yellow-500/15 text-yellow-400"
          }`}
        >
          {order.status}
        </span>
      </td>
      <td className="py-4 text-right">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdate(order.id, status);
          }}
          className="inline-flex gap-2"
        >
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="bg-black border border-white/15 text-xs p-1.5 rounded-lg text-white"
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
            aria-label={`Update order #${order.id}`}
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
                d="M5 13l4 4L19 7"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </form>
      </td>
    </tr>
  );
}
