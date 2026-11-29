"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { WarkopLogo } from "@/components/WarkopLogo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "admin">("user");
  const [error, setError] = useState("");
  const [registeredNotice, setRegisteredNotice] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("registered") === "1") {
        setRegisteredNotice(true);
      }
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login gagal.");
        return;
      }
      router.push(data.redirectTo || "/dashboard");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="flex justify-center p-6">
        <WarkopLogo href="/" />
      </header>

      <div className="flex-grow flex items-center justify-center px-4">
        <div className="w-full max-w-md oled-card p-8 md:p-10 shadow-2xl">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-heading font-bold mb-1.5 uppercase tracking-tight">
              Welcome Back
            </h1>
            <p className="text-green-400 text-xs font-semibold uppercase tracking-wider">
              Sign in to Warkop Rebahan
            </p>
          </div>

          {registeredNotice ? (
            <div className="mb-5 p-3 rounded-xl bg-green-500/15 border border-green-500/30 text-green-300 text-xs font-medium">
              Akun berhasil dibuat! Silakan login dengan email & password kamu.
            </div>
          ) : null}

          {error ? (
            <div className="mb-5 p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-medium">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit}>
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs uppercase tracking-wider font-semibold mb-2 text-gray-300"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@domain.com"
                  required
                  className="w-full p-3.5 rounded-xl text-sm field-input"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs uppercase tracking-wider font-semibold mb-2 text-gray-300"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full p-3.5 rounded-xl text-sm field-input"
                />
              </div>

              <div>
                <label
                  htmlFor="login-role"
                  className="block text-xs uppercase tracking-wider font-semibold mb-2 text-gray-300"
                >
                  Login As
                </label>
                <select
                  id="login-role"
                  value={role}
                  onChange={(e) =>
                    setRole(e.target.value === "admin" ? "admin" : "user")
                  }
                  className="w-full p-3.5 rounded-xl text-sm field-input cursor-pointer bg-[#05070a]"
                >
                  <option value="user" className="bg-[#05070a]">
                    Customer / User
                  </option>
                  <option value="admin" className="bg-[#05070a]">
                    Store Administrator
                  </option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-500 hover:bg-green-400 text-black py-3.5 rounded-xl font-bold text-sm uppercase tracking-wider mt-8 transition-colors cursor-pointer shadow-lg shadow-green-500/20 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
            >
              {loading ? "Signing In..." : "Sign In Now"}
            </button>
          </form>

          <div className="mt-8 flex flex-col gap-3">
            <p className="text-center text-xs text-gray-400">
              New to Warkop Rebahan?
            </p>
            <div className="flex gap-3">
              <Link
                href="/register"
                className="flex-1 text-center bg-white/5 border border-white/10 py-3 rounded-xl text-xs font-semibold text-gray-200 hover:border-green-500/60 hover:text-green-400 transition-colors uppercase tracking-wider cursor-pointer"
              >
                Create Account
              </Link>
              <Link
                href="/"
                className="flex-1 text-center bg-white/5 border border-white/10 py-3 rounded-xl text-xs font-semibold text-gray-200 hover:border-green-500/60 hover:text-green-400 transition-colors uppercase tracking-wider cursor-pointer"
              >
                Guest View
              </Link>
            </div>
          </div>
        </div>
      </div>

      <footer className="py-8 text-center text-xs text-gray-400">
        &copy; 2026 | WARKOP REBAHAN
      </footer>
    </div>
  );
}
