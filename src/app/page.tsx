import Link from "next/link";
import { AddToCartButton } from "@/components/AddToCartButton";
import { WarkopLogo } from "@/components/WarkopLogo";
import { getSessionUser } from "@/lib/auth";
import { listProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const categoryFilter = params.category?.trim() || "";
  const session = await getSessionUser();
  const products = await listProducts(categoryFilter);

  const isLoggedIn = Boolean(session);
  const userName = session?.fullName || "";
  const userRole = session?.role || "guest";

  return (
    <>
      <header className="sticky top-4 z-50 mx-4 md:mx-10 mt-4 nav-bar rounded-2xl px-5 md:px-6 py-3.5 flex justify-between items-center shadow-2xl">
        <WarkopLogo href="/" />

        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-gray-300">
          <Link
            href="/"
            className="text-green-400 py-2 px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500 rounded"
          >
            Home
          </Link>
          <a
            href="#categories"
            className="hover:text-green-400 transition-colors py-2 px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500 rounded"
          >
            Categories
          </a>
          <a
            href="#products"
            className="hover:text-green-400 transition-colors py-2 px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500 rounded"
          >
            Menu
          </a>
          <Link
            href="/about"
            className="hover:text-green-400 transition-colors py-2 px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500 rounded"
          >
            About
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          {isLoggedIn ? (
            <>
              <span className="hidden md:block text-xs text-gray-300 mr-1">
                Hi, <strong className="text-white">{userName.split(" ")[0]}</strong>
              </span>
              {userRole === "admin" ? (
                <Link
                  href="/admin"
                  className="text-xs font-bold uppercase tracking-wider bg-green-500 text-black px-4 py-2.5 rounded-xl hover:bg-green-400 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
                >
                  Admin Panel
                </Link>
              ) : (
                <>
                  <Link
                    href="/dashboard"
                    className="text-xs font-bold uppercase tracking-wider bg-green-500 text-black px-4 py-2.5 rounded-xl hover:bg-green-400 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
                  >
                    Dashboard
                  </Link>
                  <Link
                    href="/cart"
                    aria-label="Shopping Cart"
                    className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] bg-white/10 border border-white/10 px-3.5 py-2 rounded-xl hover:border-green-500/60 hover:bg-white/15 transition-colors text-green-400 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-4 h-4"
                      aria-hidden="true"
                    >
                      <circle cx="8" cy="21" r="1" />
                      <circle cx="19" cy="21" r="1" />
                      <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
                    </svg>
                  </Link>
                </>
              )}
            </>
          ) : (
            <>
              <Link
                href="/dashboard"
                className="text-xs font-semibold uppercase tracking-wider text-gray-200 hover:text-green-400 transition-colors px-3 py-2.5 rounded-xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
              >
                Pesanan
              </Link>
              <Link
                href="/cart"
                aria-label="Shopping Cart"
                className="inline-flex items-center justify-center bg-green-500 text-black p-2.5 rounded-xl hover:bg-green-400 transition-colors shadow-md shadow-green-500/20 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                  aria-hidden="true"
                >
                  <circle cx="8" cy="21" r="1" />
                  <circle cx="19" cy="21" r="1" />
                  <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
                </svg>
              </Link>
              <Link
                href="/login"
                className="text-xs font-semibold uppercase tracking-wider text-gray-300 border border-white/15 px-3.5 py-2 rounded-xl hover:border-green-500/60 hover:text-green-400 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
              >
                Admin
              </Link>
            </>
          )}
        </div>
      </header>

      <section className="text-center py-20 md:py-24 px-6">
        <div className="oled-card max-w-4xl mx-auto p-10 md:p-16 shadow-2xl">
          <h1 className="text-4xl md:text-6xl font-heading font-bold mb-5 tracking-tight leading-tight uppercase text-white">
            WARKOP <br />
            <span className="text-green-500">REBAHAN</span>
          </h1>
          <p className="text-base md:text-lg mb-8 leading-relaxed text-gray-300 max-w-xl mx-auto">
            Tempat ngopi santai sekaligus makan kenyang tanpa bikin kantong bolong.
          </p>
          <a
            href="#products"
            className="inline-flex items-center justify-center bg-green-500 text-black px-8 py-3.5 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-green-400 transition-colors shadow-lg shadow-green-500/20 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
          >
            Explore Shop
          </a>
        </div>
      </section>

      <section id="categories" className="py-12 px-6 scroll-mt-28">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          <Link
            href="/?category=Minuman#products"
            className="oled-card overflow-hidden group interactive-card cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
          >
            <div className="h-52 overflow-hidden relative bg-black">
              <img
                src="/kategori/minuman.jpg"
                alt="Kategori Minuman"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            </div>
            <div className="p-6 text-center">
              <h3 className="text-lg font-heading font-bold text-white group-hover:text-green-400 transition-colors">
                Minuman
              </h3>
              <p className="text-xs font-medium text-green-400 mt-1">
                Aneka Macam Minuman
              </p>
            </div>
          </Link>

          <Link
            href="/?category=MakananBerat#products"
            className="oled-card overflow-hidden group interactive-card cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
          >
            <div className="h-52 overflow-hidden relative bg-black">
              <img
                src="/kategori/makananberat.jpg"
                alt="Kategori Makanan Berat"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            </div>
            <div className="p-6 text-center">
              <h3 className="text-lg font-heading font-bold text-white group-hover:text-green-400 transition-colors">
                Makanan Berat
              </h3>
              <p className="text-xs font-medium text-green-400 mt-1">
                Aneka Macam Makanan Berat
              </p>
            </div>
          </Link>

          <Link
            href="/?category=MiInstan#products"
            className="oled-card overflow-hidden group interactive-card cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
          >
            <div className="h-52 overflow-hidden relative bg-black">
              <img
                src="/kategori/miinstan.jpg"
                alt="Kategori Mie Instan"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            </div>
            <div className="p-6 text-center">
              <h3 className="text-lg font-heading font-bold text-white group-hover:text-green-400 transition-colors">
                Mie Instan
              </h3>
              <p className="text-xs font-medium text-green-400 mt-1">
                Aneka Macam Mie Instan
              </p>
            </div>
          </Link>
        </div>
      </section>

      <section
        id="products"
        className="py-16 px-6 max-w-7xl mx-auto w-full scroll-mt-28"
      >
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-4">
          <div>
            <h2 className="text-3xl md:text-4xl font-heading font-bold tracking-tight uppercase text-white">
              Product <span className="text-green-500">Gallery</span>
            </h2>
            <div className="flex items-center gap-3 mt-2">
              <div className="h-[2px] w-10 bg-green-500" />
              <p className="text-gray-300 text-xs font-semibold uppercase tracking-wider">
                {categoryFilter ? (
                  <>
                    Viewing:{" "}
                    <span className="text-green-400">{categoryFilter}</span>
                  </>
                ) : (
                  "All Menu"
                )}
              </p>
            </div>
          </div>
          {categoryFilter ? (
            <Link
              href="/#products"
              className="text-xs font-bold uppercase tracking-wider bg-green-500/15 border border-green-500/30 text-green-400 px-5 py-2.5 rounded-xl hover:bg-green-500 hover:text-black transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
            >
              Reset Filter
            </Link>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.length > 0 ? (
            products.map((row) => {
              const displayPrice = Math.round(row.price * 1000).toLocaleString("id-ID");
              const stock = row.stock;
              return (
                <div
                  key={row.id}
                  className="oled-card overflow-hidden flex flex-col interactive-card group"
                >
                  <div className="relative h-64 overflow-hidden bg-black">
                    <img
                      src={row.image}
                      alt={row.name}
                      className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
                        stock <= 0 ? "grayscale opacity-50" : ""
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    {stock <= 0 ? (
                      <div className="absolute top-3 left-3 bg-red-600 text-white text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                        Sold Out
                      </div>
                    ) : null}
                  </div>

                  <div className="p-5 flex-grow">
                    <p className="text-xs font-semibold uppercase tracking-wider text-green-400 mb-1">
                      {row.category || "Menu"}
                    </p>
                    <h3 className="text-base font-heading font-bold text-white mb-2 group-hover:text-green-400 transition-colors">
                      {row.name}
                    </h3>
                    <p className="text-white font-bold text-xl mb-1.5">
                      Rp {displayPrice}
                    </p>
                    <p
                      className={`text-xs font-semibold ${
                        stock > 0 ? "text-green-400" : "text-red-400"
                      }`}
                    >
                      Stock: {stock > 0 ? "Ready" : "Out Of Stock"}
                    </p>
                  </div>

                  <div className="p-4 bg-white/[0.03] border-t border-white/10 text-center">
                    {userRole === "admin" ? (
                      <Link
                        href="/admin"
                        className="block w-full py-2.5 px-3 bg-green-500/15 text-green-400 rounded-xl text-xs font-bold uppercase tracking-wider border border-green-500/30 hover:bg-green-500 hover:text-black transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
                      >
                        Manage Stock
                      </Link>
                    ) : stock > 0 ? (
                      <AddToCartButton productId={row.id} />
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="block w-full py-2.5 px-3 bg-white/5 text-gray-400 rounded-xl text-xs font-bold uppercase tracking-wider cursor-not-allowed"
                      >
                        Out of Stock
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-full py-24 text-center text-sm font-medium text-gray-400">
              No Items Found
            </div>
          )}
        </div>
      </section>

      <footer className="text-center py-14 bg-black/80 border-t border-green-500/15 mt-auto px-6">
        <div className="mb-3">
          <Link
            href="/"
            className="text-xl font-heading font-bold tracking-tight text-white"
          >
            WARKOP <span className="text-green-500">REBAHAN</span>
          </Link>
        </div>
        <p className="text-xs text-gray-400">
          &copy; 2026 Warkop Rebahan — Tempat ngopi santai sekaligus makan kenyang tanpa bikin kantong bolong.
        </p>
      </footer>
    </>
  );
}
