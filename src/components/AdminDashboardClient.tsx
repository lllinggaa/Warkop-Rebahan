"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { WarkopLogo } from "@/components/WarkopLogo";
import type { Order, Product } from "@/lib/types";

const CATEGORY_OPTIONS = [
  { value: "Minuman", label: "Minuman" },
  { value: "MakananBerat", label: "Makanan Berat" },
  { value: "MiInstan", label: "Mie Instan" },
] as const;

function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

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
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [showAddForm, setShowAddForm] = useState(false);

  // New product form state (price in full Rupiah, e.g. 15000)
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [priceRp, setPriceRp] = useState("");
  const [stock, setStock] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [creating, setCreating] = useState(false);

  const stats = useMemo(() => {
    const lowStockCount = products.filter((p) => p.stock <= 5).length;
    const activeOrdersCount = orders.filter(
      (o) =>
        o.status === "Pending" ||
        o.status === "Menunggu QRIS" ||
        o.status === "Paid"
    ).length;
    const paidRevenue = orders
      .filter(
        (o) =>
          o.status === "Paid" ||
          o.status === "Ready To Pickup" ||
          o.status === "Completed"
      )
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    return {
      totalProducts: products.length,
      lowStockCount,
      activeOrdersCount,
      paidRevenue,
    };
  }, [products, orders]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat =
        categoryFilter === "ALL" || (p.category || "") === categoryFilter;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [products, searchQuery, categoryFilter]);

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    const numericRp = Number(priceRp);
    if (!Number.isFinite(numericRp) || numericRp < 50) {
      alert("Masukkan harga minimal Rp 50 (contoh: 50, 500, 15000).");
      return;
    }

    setCreating(true);
    try {
      const fd = new FormData();
      fd.append("product_name", name);
      fd.append("category", category);
      fd.append("description", description);
      // DB stores price in thousands (15 => Rp 15.000)
      fd.append("price", String(numericRp / 1000));
      fd.append("stock", stock);
      if (image) fd.append("image", image);

      const res = await fetch("/api/admin/products", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.product) {
        setProducts((prev) => [data.product, ...prev]);
        setName("");
        setCategory("");
        setDescription("");
        setPriceRp("");
        setStock("");
        setImage(null);
        setShowAddForm(false);
        setMessage(`Menu "${data.product.name}" berhasil ditambahkan!`);
        router.refresh();
      } else {
        alert(data.error || "Gagal menambah produk.");
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdateProduct(
    productId: number,
    nextCategory: string,
    nextPriceThousands: number,
    nextStock: number
  ): Promise<boolean> {
    const res = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: productId,
        category: nextCategory,
        price: nextPriceThousands,
        stock: nextStock,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? {
                ...p,
                category: nextCategory,
                price: nextPriceThousands,
                stock: nextStock,
              }
            : p
        )
      );
      setMessage(
        data.message ||
          `Harga (${formatRupiah(nextPriceThousands * 1000)}) & stok berhasil diperbarui!`
      );
      router.refresh();
      return true;
    }
    alert(data.error || "Gagal memperbarui produk.");
    return false;
  }

  async function handleDeleteProduct(productId: number, productName: string) {
    if (!confirm(`Hapus menu "${productName}"?`)) return;
    const res = await fetch(`/api/admin/products?id=${productId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setMessage(`Menu "${productName}" dihapus.`);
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
      setMessage(data.message || `Order #${orderId} diperbarui ke ${status}.`);
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen px-4 py-4 md:px-6 md:py-6">
      {/* Top Sticky Navbar */}
      <header className="max-w-7xl mx-auto nav-bar rounded-2xl px-4 md:px-7 py-3.5 mb-6 sticky top-3 z-50 shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <WarkopLogo href="/" />

          <nav
            aria-label="Navigasi Dashboard"
            className="hidden md:flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"
          >
            <a
              href="#inventory"
              className="px-3.5 py-2 rounded-xl bg-green-500/15 text-green-400 border border-green-500/30 transition-colors cursor-pointer"
            >
              Inventory
            </a>
            <a
              href="#orders"
              className="px-3.5 py-2 rounded-xl text-gray-300 hover:text-green-400 hover:bg-white/5 transition-colors cursor-pointer"
            >
              Live Orders
            </a>
            <Link
              href="/admin/orders"
              className="px-3.5 py-2 rounded-xl text-gray-300 hover:text-green-400 hover:bg-white/5 transition-colors cursor-pointer"
            >
              Analytics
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

          <div className="flex items-center gap-2">
            <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-mono text-gray-300 uppercase">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  storageMode === "cookie-fallback"
                    ? "bg-amber-400"
                    : "bg-green-400"
                }`}
              />
              {storageMode}
            </span>
            <a
              href="/api/auth/logout"
              className="bg-red-500/15 text-red-400 border border-red-500/30 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
            >
              Logout
            </a>
          </div>
        </div>

        {/* Mobile Quick Navigation Pills */}
        <nav
          aria-label="Navigasi Mobile"
          className="flex md:hidden items-center gap-2 overflow-x-auto pt-3 mt-3 border-t border-white/10 text-[11px] font-bold uppercase tracking-wider"
        >
          <a
            href="#inventory"
            className="shrink-0 px-3 py-1.5 rounded-lg bg-green-500/15 text-green-400 border border-green-500/30"
          >
            Inventory
          </a>
          <a
            href="#orders"
            className="shrink-0 px-3 py-1.5 rounded-lg bg-white/5 text-gray-300"
          >
            Orders
          </a>
          <Link
            href="/admin/orders"
            className="shrink-0 px-3 py-1.5 rounded-lg bg-white/5 text-gray-300"
          >
            Analytics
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

      <main className="max-w-7xl mx-auto space-y-6">
        {/* Storage Fallback Warning */}
        {storageMode === "cookie-fallback" ? (
          <div className="p-4 bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs leading-relaxed rounded-2xl">
            <strong className="uppercase tracking-wider text-amber-300">
              Mode Fallback (Tanpa Database Bersama):
            </strong>{" "}
            Saat ini Vercel belum terhubung ke database bersama. Tambahkan{" "}
            <code className="text-white">DATABASE_URL</code> (Neon Postgres),{" "}
            <code className="text-white">MYSQL_URL</code>, atau{" "}
            <code className="text-white">UPSTASH_REDIS_REST_URL</code> di Vercel
            Environment Variables agar order lintas perangkat sinkron.
          </div>
        ) : null}

        {/* Feedback Toast Banner */}
        {message ? (
          <div
            role="status"
            className="flex items-center justify-between gap-3 p-4 bg-green-500/15 border border-green-500/30 text-green-300 text-xs font-medium rounded-2xl"
          >
            <span>{message}</span>
            <button
              type="button"
              onClick={() => setMessage("")}
              className="text-green-200 hover:text-white text-xs font-bold uppercase cursor-pointer"
            >
              Tutup
            </button>
          </div>
        ) : null}

        {/* Bento KPI Summary Strip (Full-width, symmetrical) */}
        <section
          aria-label="Ringkasan Toko"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="oled-card p-5 border border-white/10">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Total Menu
            </p>
            <p className="mt-2 font-mono text-2xl md:text-3xl font-bold text-white tabular-nums">
              {stats.totalProducts}
            </p>
            <p className="mt-1 text-[11px] text-gray-400">Produk di katalog</p>
          </div>

          <div className="oled-card p-5 border border-white/10">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Stok Menipis
            </p>
            <p
              className={`mt-2 font-mono text-2xl md:text-3xl font-bold tabular-nums ${
                stats.lowStockCount > 0 ? "text-amber-400" : "text-green-400"
              }`}
            >
              {stats.lowStockCount}
            </p>
            <p className="mt-1 text-[11px] text-gray-400">Stok &le; 5 item</p>
          </div>

          <div className="oled-card p-5 border border-white/10">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Order Aktif
            </p>
            <p className="mt-2 font-mono text-2xl md:text-3xl font-bold text-green-400 tabular-nums">
              {stats.activeOrdersCount}
            </p>
            <p className="mt-1 text-[11px] text-gray-400">
              Menunggu / Siap Proses
            </p>
          </div>

          <div className="oled-card p-5 border border-green-500/25 bg-green-500/[0.04]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-green-400">
              Omzet Terkonfirmasi
            </p>
            <p className="mt-2 font-mono text-xl md:text-2xl font-bold text-white tabular-nums truncate">
              {formatRupiah(stats.paidRevenue)}
            </p>
            <p className="mt-1 text-[11px] text-gray-400">
              Paid, Pickup & Completed
            </p>
          </div>
        </section>

        {/* Full-Width Inventory & Setting Harga Section */}
        <section
          id="inventory"
          className="oled-card p-5 md:p-7 shadow-xl scroll-mt-24 space-y-6"
        >
          {/* Section Header + Search + Add Menu CTA */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-white/10">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-green-400">
                <span className="w-2 h-2 bg-green-500 rounded-full" />
                Inventory & Setting Harga
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Atur kategori, harga jual (Rupiah), dan stok menu secara langsung.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari menu..."
                aria-label="Cari menu"
                className="w-full sm:w-60 px-3.5 py-2.5 rounded-xl text-xs field-input"
              />
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0 ${
                  showAddForm
                    ? "bg-white/10 text-white border border-white/20 hover:bg-white/15"
                    : "bg-green-500 text-black hover:bg-green-400 shadow-lg shadow-green-500/20"
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  {showAddForm ? (
                    <path
                      d="M6 18L18 6M6 6l12 12"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : (
                    <path
                      d="M12 4v16m8-8H4"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>
                {showAddForm ? "Tutup Form" : "Tambah Menu"}
              </button>
            </div>
          </div>

          {/* Collapsible Full-Width Add Menu Form (No Stuck Sidebar) */}
          {showAddForm ? (
            <form
              onSubmit={handleCreateProduct}
              className="p-5 md:p-6 rounded-2xl bg-[#070b11] border border-green-500/30 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-green-400">
                  Tambah Menu Baru
                </h3>
                {Number(priceRp) > 0 ? (
                  <span className="text-xs font-mono font-bold text-green-300">
                    Harga Jual: {formatRupiah(Number(priceRp))}
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label
                    htmlFor="new-prod-name"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-gray-300 mb-1.5"
                  >
                    Nama Menu
                  </label>
                  <input
                    id="new-prod-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Kopi Susu Gula Aren"
                    required
                    className="w-full p-3 rounded-xl text-xs field-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-prod-cat"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-gray-300 mb-1.5"
                  >
                    Kategori
                  </label>
                  <select
                    id="new-prod-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                    className="w-full p-3 rounded-xl text-xs field-input cursor-pointer bg-[#05070a]"
                  >
                    <option value="" disabled className="bg-[#05070a]">
                      Pilih Kategori
                    </option>
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option
                        key={opt.value}
                        value={opt.value}
                        className="bg-[#05070a]"
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="new-prod-price"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-gray-300 mb-1.5"
                  >
                    Harga (Rp)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-gray-400">
                      Rp
                    </span>
                    <input
                      id="new-prod-price"
                      type="number"
                      min={50}
                      step={50}
                      value={priceRp}
                      onChange={(e) => setPriceRp(e.target.value)}
                      placeholder="15000"
                      required
                      className="w-full pl-9 pr-3 py-3 rounded-xl text-xs font-mono tabular-nums field-input"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="new-prod-stock"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-gray-300 mb-1.5"
                  >
                    Stok Awal
                  </label>
                  <input
                    id="new-prod-stock"
                    type="number"
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="20"
                    required
                    className="w-full p-3 rounded-xl text-xs font-mono tabular-nums field-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                <div className="lg:col-span-6">
                  <label
                    htmlFor="new-prod-desc"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-gray-300 mb-1.5"
                  >
                    Deskripsi Singkat
                  </label>
                  <input
                    id="new-prod-desc"
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Keterangan menu, level pedas, varian, dll..."
                    required
                    className="w-full p-3 rounded-xl text-xs field-input"
                  />
                </div>

                <div className="lg:col-span-4">
                  <label
                    htmlFor="new-prod-img"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-gray-300 mb-1.5"
                  >
                    Foto Menu
                  </label>
                  <input
                    id="new-prod-img"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImage(e.target.files?.[0] ?? null)}
                    className="w-full p-2 bg-white/[0.03] border border-white/10 rounded-xl text-xs text-gray-300 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:bg-green-500/20 file:text-green-400 file:border-0 file:font-semibold cursor-pointer"
                  />
                </div>

                <div className="lg:col-span-2">
                  <button
                    type="submit"
                    disabled={creating}
                    className="w-full h-[42px] bg-green-500 hover:bg-green-400 text-black font-bold rounded-xl text-xs uppercase tracking-wider transition-colors cursor-pointer shadow-lg shadow-green-500/20 disabled:opacity-60"
                  >
                    {creating ? "Menyimpan..." : "Publish"}
                  </button>
                </div>
              </div>
            </form>
          ) : null}

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {[
              { value: "ALL", label: `Semua (${products.length})` },
              ...CATEGORY_OPTIONS.map((c) => ({
                value: c.value,
                label: `${c.label} (${
                  products.filter((p) => p.category === c.value).length
                })`,
              })),
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setCategoryFilter(tab.value)}
                className={`px-3.5 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer border ${
                  categoryFilter === tab.value
                    ? "bg-green-500 text-black border-green-500"
                    : "bg-white/[0.03] text-gray-300 border-white/10 hover:border-green-500/50 hover:text-green-400"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* 3-Column Balanced Product Grid */}
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredProducts.map((row) => (
                <ProductRowCard
                  key={row.id}
                  product={row}
                  onUpdate={handleUpdateProduct}
                  onDelete={handleDeleteProduct}
                />
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-gray-400 border border-dashed border-white/10 rounded-2xl">
              Tidak ada menu yang cocok dengan filter saat ini.
            </div>
          )}
        </section>

        {/* Full-Width Live Orders Section */}
        <section
          id="orders"
          className="oled-card p-5 md:p-7 shadow-xl scroll-mt-24"
        >
          <div className="flex items-center justify-between gap-3 pb-5 mb-5 border-b border-white/10">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-green-400">
                <span className="w-2 h-2 bg-green-500 rounded-full" />
                Live Orders
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Pantau pesanan masuk, metode bayar, dan perbarui status antrean.
              </p>
            </div>
            <Link
              href="/admin/orders"
              className="text-[11px] font-bold uppercase tracking-wider text-green-400 hover:text-green-300 transition-colors"
            >
              Lihat Analytics &rarr;
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-gray-400 border-b border-white/10 uppercase tracking-wider font-bold text-[11px]">
                  <th className="pb-3 px-3">Order</th>
                  <th className="pb-3 px-3">Catatan / Meja</th>
                  <th className="pb-3 px-3">Total</th>
                  <th className="pb-3 px-3">Status</th>
                  <th className="pb-3 px-3 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {orders.length > 0 ? (
                  orders.map((order) => (
                    <OrderStatusRow
                      key={order.id}
                      order={order}
                      onUpdate={handleUpdateOrderStatus}
                    />
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-12 text-center text-gray-400 text-xs"
                    >
                      Belum ada pesanan masuk.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className="py-12 text-center text-gray-400 text-xs">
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
  onUpdate: (
    id: number,
    cat: string,
    priceThousands: number,
    stock: number
  ) => Promise<boolean>;
  onDelete: (id: number, name: string) => void;
}) {
  const [cat, setCat] = useState(product.category || "Minuman");
  const [priceRp, setPriceRp] = useState(
    String(Math.round(product.price * 1000))
  );
  const [stock, setStock] = useState(String(product.stock));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const [prevProduct, setPrevProduct] = useState(product);
  if (product !== prevProduct) {
    setPrevProduct(product);
    if (!dirty) {
      setCat(product.category || "Minuman");
      setPriceRp(String(Math.round(product.price * 1000)));
      setStock(String(product.stock));
    }
  }

  const stockBadge =
    product.stock <= 0
      ? "bg-red-500/15 text-red-400 border-red-500/30"
      : product.stock <= 5
        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
        : "bg-green-500/15 text-green-400 border-green-500/30";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericRp = Number(priceRp);
    const numericStock = Number(stock);
    if (!Number.isFinite(numericRp) || numericRp < 50) {
      alert("Harga minimal Rp 50.");
      return;
    }
    if (!Number.isFinite(numericStock) || numericStock < 0) {
      alert("Stok tidak valid.");
      return;
    }
    setSaving(true);
    try {
      const ok = await onUpdate(
        product.id,
        cat,
        numericRp / 1000,
        numericStock
      );
      if (ok) setDirty(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-[#070b11] border border-white/10 hover:border-green-500/30 transition-colors p-4 rounded-2xl flex flex-col justify-between gap-4">
      <div className="flex gap-3.5 items-start">
        <img
          src={product.image}
          alt={product.name}
          className="w-16 h-16 object-cover rounded-xl border border-white/10 shrink-0 bg-black"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-white leading-snug line-clamp-1">
              {product.name}
            </h3>
            <button
              type="button"
              onClick={() => onDelete(product.id, product.name)}
              aria-label={`Delete ${product.name}`}
              title="Hapus menu"
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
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

          <p className="text-[11px] text-gray-400 line-clamp-1 mt-0.5">
            {product.description}
          </p>

          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span className="font-mono text-xs font-bold text-green-400 tabular-nums">
              {formatRupiah(product.price * 1000)}
            </span>
            <span
              className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${stockBadge}`}
            >
              {product.stock <= 0 ? "Habis" : `Stok ${product.stock}`}
            </span>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-2.5 border-t border-white/10 pt-3"
      >
        <div>
          <label
            htmlFor={`cat-${product.id}`}
            className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1"
          >
            Kategori
          </label>
          <select
            id={`cat-${product.id}`}
            value={cat}
            onChange={(e) => {
              setCat(e.target.value);
              setDirty(true);
            }}
            className="w-full px-2.5 py-2 text-xs rounded-lg cursor-pointer field-input bg-[#05070a]"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-[#05070a]">
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-12 gap-2 items-end">
          <div className="col-span-6">
            <label
              htmlFor={`price-${product.id}`}
              className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1"
            >
              Harga (Rp)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-gray-400">
                Rp
              </span>
              <input
                id={`price-${product.id}`}
                type="number"
                min={50}
                step={50}
                value={priceRp}
                onChange={(e) => {
                  setPriceRp(e.target.value);
                  setDirty(true);
                }}
                className="w-full pl-8 pr-2 py-2 text-xs font-mono tabular-nums rounded-lg field-input"
              />
            </div>
          </div>

          <div className="col-span-3">
            <label
              htmlFor={`stock-${product.id}`}
              className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1"
            >
              Stok
            </label>
            <input
              id={`stock-${product.id}`}
              type="number"
              min={0}
              value={stock}
              onChange={(e) => {
                setStock(e.target.value);
                setDirty(true);
              }}
              className="w-full px-2.5 py-2 text-xs font-mono tabular-nums rounded-lg field-input"
            />
          </div>

          <div className="col-span-3">
            <button
              type="submit"
              disabled={saving}
              aria-label={`Save ${product.name}`}
              className="w-full h-[34px] bg-green-500/20 text-green-400 border border-green-500/30 rounded-lg text-[11px] font-bold uppercase tracking-wider hover:bg-green-500 hover:text-black transition-colors cursor-pointer disabled:opacity-50"
            >
              {saving ? "..." : "Simpan"}
            </button>
          </div>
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
      <td className="py-3.5 px-3 whitespace-nowrap">
        <div className="font-mono font-bold text-green-400">#{order.id}</div>
        <div className="text-[10px] uppercase text-gray-400 mt-0.5">
          {order.payment_method.toUpperCase() === "COD"
            ? "Cash"
            : order.payment_method}
        </div>
      </td>
      <td className="py-3.5 px-3 text-gray-200 max-w-[260px] truncate">
        {order.address || "-"}
      </td>
      <td className="py-3.5 px-3 font-mono font-bold text-white tabular-nums whitespace-nowrap">
        {formatRupiah(order.total)}
      </td>
      <td className="py-3.5 px-3 whitespace-nowrap">
        <span
          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase ${
            order.status === "Ready To Pickup" ||
            order.status === "Completed" ||
            order.status === "Paid"
              ? "bg-green-500/15 text-green-400"
              : order.status === "Cancelled"
                ? "bg-red-500/15 text-red-400"
                : "bg-amber-500/15 text-amber-300"
          }`}
        >
          {order.status}
        </span>
      </td>
      <td className="py-3.5 px-3 text-right whitespace-nowrap">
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
            aria-label={`Status order #${order.id}`}
            className="bg-black border border-white/15 text-xs px-2 py-1.5 rounded-lg text-white cursor-pointer"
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
            className="bg-green-500 text-black px-3 py-1.5 rounded-lg hover:bg-green-400 transition-colors cursor-pointer font-bold text-[11px]"
          >
            OK
          </button>
        </form>
      </td>
    </tr>
  );
}
