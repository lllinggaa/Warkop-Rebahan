import Link from "next/link";
import { WarkopLogo } from "@/components/WarkopLogo";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const session = await getSessionUser();

  return (
    <>
      <header className="sticky top-4 z-50 mx-6 mt-4 nav-bar rounded-2xl px-8 py-4 flex justify-between items-center">
        <WarkopLogo href="/" />
        <nav className="hidden md:flex gap-8 text-xs font-semibold uppercase tracking-wider text-gray-300">
          <Link href="/" className="hover:text-green-400 transition-colors">
            Home
          </Link>
          <Link href="/about" className="text-green-400">
            About
          </Link>
          <Link
            href="/#products"
            className="hover:text-green-400 transition-colors"
          >
            Menu
          </Link>
        </nav>
        <div>
          {session ? (
            <Link
              href={session.role === "admin" ? "/admin" : "/dashboard"}
              className="bg-green-500 text-black px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-green-400 transition-colors"
            >
              Dashboard
            </Link>
          ) : (
            <Link
              href="/login"
              className="bg-green-500 text-black px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-green-400 transition-colors"
            >
              Login
            </Link>
          )}
        </div>
      </header>

      <main className="flex-grow container mx-auto px-6 py-16">
        <div className="max-w-4xl mx-auto oled-card p-10 md:p-16">
          <h1 className="text-4xl md:text-5xl font-heading font-bold mb-8 text-center tracking-tight">
            Our <span className="text-green-500">Story.</span>
          </h1>

          <div className="space-y-8 text-gray-300 leading-relaxed text-lg">
            <p>
              Selamat datang di{" "}
              <span className="font-bold text-white">Warkop Rebahan</span>.
              Tempat ngopi santai sekaligus makan kenyang tanpa bikin kantong
              bolong.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-8">
              <div className="border-l-4 border-green-500 pl-6">
                <h3 className="text-white font-bold text-xl mb-2 italic">
                  Aneka Minuman
                </h3>
                <p className="text-sm text-gray-300">
                  Kopi, teh, Nutrisari, hingga Teajus segar yang bisa dipesan
                  panas maupun dingin.
                </p>
              </div>
              <div className="border-l-4 border-green-500 pl-6">
                <h3 className="text-white font-bold text-xl mb-2 italic">
                  Makanan &amp; Mie Instan
                </h3>
                <p className="text-sm text-gray-300">
                  Pilihan ayam geprek, ayam lava, chicken katsu, serta berbagai
                  varian mie instan hangat.
                </p>
              </div>
            </div>

            <p className="text-center italic text-green-400 font-semibold py-6 border-y border-white/10">
              &ldquo;Tempat ngopi santai sekaligus makan kenyang tanpa bikin
              kantong bolong.&rdquo;
            </p>

            <div className="text-center pt-6">
              <h2 className="text-2xl font-bold text-white mb-4">
                Kenapa Memilih Kami?
              </h2>
              <ul className="flex flex-wrap justify-center gap-4 text-xs font-bold uppercase tracking-wider">
                <li className="bg-white/5 px-4 py-2 rounded-full border border-white/10">
                  Harga Bersahabat
                </li>
                <li className="bg-white/5 px-4 py-2 rounded-full border border-white/10">
                  Cepat Disajikan
                </li>
                <li className="bg-white/5 px-4 py-2 rounded-full border border-white/10">
                  Banyak Pilihan Varian
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      <footer className="text-center py-10 text-xs text-gray-400">
        &copy; 2026 | WARKOP REBAHAN
      </footer>
    </>
  );
}
