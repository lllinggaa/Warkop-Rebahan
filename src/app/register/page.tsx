"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { WarkopLogo } from "@/components/WarkopLogo";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "admin">("user");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, location, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registrasi gagal.");
        return;
      }
      router.push("/login?registered=1");
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="flex justify-center items-center px-6 py-4 nav-bar mx-6 mt-4 rounded-2xl">
        <WarkopLogo href="/" />
      </header>

      <div className="flex-grow flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg oled-card p-8 md:p-10 shadow-2xl">
          <h1 className="text-3xl font-heading font-bold text-center mb-2">
            Register
          </h1>
          <p className="text-center text-gray-400 mb-8 text-sm">
            Join us! Create your account to start ordering.
          </p>

          {error ? (
            <div className="mb-5 p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-medium">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-xs uppercase tracking-wider font-semibold mb-2 text-gray-300"
                >
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama lengkap"
                  required
                  className="w-full p-3.5 rounded-xl text-sm field-input"
                />
              </div>
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs uppercase tracking-wider font-semibold mb-2 text-gray-300"
                >
                  Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  required
                  className="w-full p-3.5 rounded-xl text-sm field-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
              <div>
                <label
                  htmlFor="reg-phone"
                  className="block text-xs uppercase tracking-wider font-semibold mb-2 text-gray-300"
                >
                  Phone
                </label>
                <input
                  id="reg-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812..."
                  required
                  className="w-full p-3.5 rounded-xl text-sm field-input"
                />
              </div>
              <div>
                <label
                  htmlFor="reg-location"
                  className="block text-xs uppercase tracking-wider font-semibold mb-2 text-gray-300"
                >
                  Location
                </label>
                <input
                  id="reg-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Jakarta"
                  required
                  className="w-full p-3.5 rounded-xl text-sm field-input"
                />
              </div>
            </div>

            <div className="mb-5">
              <label
                htmlFor="reg-password"
                className="block text-xs uppercase tracking-wider font-semibold mb-2 text-gray-300"
              >
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full p-3.5 rounded-xl text-sm field-input"
              />
            </div>

            <div className="mb-7">
              <label
                htmlFor="reg-role"
                className="block text-xs uppercase tracking-wider font-semibold mb-2 text-gray-300"
              >
                Role
              </label>
              <select
                id="reg-role"
                value={role}
                onChange={(e) =>
                  setRole(e.target.value === "admin" ? "admin" : "user")
                }
                className="w-full p-3.5 rounded-xl text-sm field-input cursor-pointer bg-[#05070a]"
              >
                <option value="user" className="bg-[#05070a]">
                  User
                </option>
                <option value="admin" className="bg-[#05070a]">
                  Admin
                </option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-500 text-black px-4 py-3.5 rounded-xl text-sm uppercase tracking-wider font-bold hover:bg-green-400 transition-colors shadow-lg shadow-green-500/20 cursor-pointer disabled:opacity-60"
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <div className="mt-8 flex items-center justify-between gap-4">
            <hr className="flex-grow border-white/10" />
            <span className="text-gray-400 text-xs font-semibold">
              Already a member?
            </span>
            <hr className="flex-grow border-white/10" />
          </div>

          <div className="mt-5 flex gap-3">
            <Link
              href="/login"
              className="flex-1 text-center bg-white/5 text-gray-200 px-4 py-3 rounded-xl hover:border-green-500/60 hover:text-green-400 transition-colors text-xs font-bold border border-white/10 uppercase tracking-wider cursor-pointer"
            >
              Login
            </Link>
            <Link
              href="/"
              className="flex-1 text-center bg-white/5 text-gray-200 px-4 py-3 rounded-xl hover:border-green-500/60 hover:text-green-400 transition-colors text-xs font-bold border border-white/10 uppercase tracking-wider cursor-pointer"
            >
              Home
            </Link>
          </div>
        </div>
      </div>

      <footer className="text-center py-6 text-gray-400 text-xs">
        &copy; 2026 | WARKOP REBAHAN
      </footer>
    </div>
  );
}
