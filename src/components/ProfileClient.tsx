"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { WarkopLogo } from "@/components/WarkopLogo";
import type { User } from "@/lib/types";

export function ProfileClient({ user }: { user: User }) {
  const router = useRouter();
  const [name, setName] = useState(user.full_name);
  const [email, setEmail] = useState(user.email);
  const [file, setFile] = useState<File | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [showDanger, setShowDanger] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const fd = new FormData();
    fd.append("full_name", name);
    fd.append("email", email);
    if (file) fd.append("profile_pic", file);

    const res = await fetch("/api/profile", { method: "PATCH", body: fd });
    if (res.ok) {
      router.push("/dashboard");
      router.refresh();
    }
  }

  async function handlePassword(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "change_password",
        new_password: newPassword,
      }),
    });
    if (res.ok) {
      router.push("/dashboard");
      router.refresh();
    }
  }

  async function handleDeleteAccount() {
    if (!confirm("Permanent delete?")) return;
    const res = await fetch("/api/profile", { method: "DELETE" });
    if (res.ok) {
      router.push("/register");
      router.refresh();
    }
  }

  return (
    <div className="p-6 min-h-screen">
      <header className="max-w-4xl mx-auto flex justify-center items-center px-6 py-4 oled-card mb-10">
        <WarkopLogo href="/dashboard" />
      </header>

      <div className="max-w-xl mx-auto oled-card p-10">
        <h1 className="text-3xl font-heading font-bold text-center mb-2">
          My Profile
        </h1>
        <p className="text-center text-gray-400 mb-8 text-sm">
          Update your account settings
        </p>

        <div className="flex flex-col items-center mb-10">
          <img
            src={user.profile_picture || "/profile_picture/default.jpg"}
            alt={user.full_name}
            className="w-32 h-32 rounded-full object-cover border-4 border-green-500 shadow-2xl mb-4"
          />
          <span className="text-xs text-gray-400 uppercase tracking-wider font-bold">
            Current Avatar
          </span>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          <div>
            <label className="block text-xs uppercase tracking-wider font-bold text-gray-300 mb-2">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full p-3.5 rounded-xl field-input"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider font-bold text-gray-300 mb-2">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full p-3.5 rounded-xl field-input"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider font-bold text-gray-300 mb-2">
              Upload New Picture
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full p-2 rounded-xl text-sm field-input file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-green-500 file:text-black file:font-bold hover:file:bg-green-400 cursor-pointer"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-green-500 text-black py-4 rounded-xl font-bold hover:bg-green-400 transition-colors cursor-pointer"
          >
            SAVE &amp; BACK TO DASHBOARD
          </button>
        </form>

        <div className="mt-10 pt-8 border-t border-white/10 grid grid-cols-2 gap-4">
          <Link
            href="/dashboard"
            className="text-center bg-white/5 py-3 rounded-xl text-xs font-bold border border-white/10 hover:bg-white/10 transition-colors uppercase tracking-wider"
          >
            Cancel
          </Link>
          <button
            type="button"
            onClick={() => setShowDanger((v) => !v)}
            className="bg-red-600/15 text-red-400 py-3 rounded-xl text-xs font-bold border border-red-600/30 hover:bg-red-600 hover:text-white transition-colors uppercase tracking-wider cursor-pointer"
          >
            Account Settings
          </button>
        </div>

        {showDanger ? (
          <div className="mt-8 p-6 bg-red-900/20 border border-red-900/50 rounded-2xl">
            <form onSubmit={handlePassword} className="mb-6">
              <label className="block text-xs font-bold mb-2">
                NEW PASSWORD
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="w-full p-2.5 mb-2 rounded-lg text-sm field-input"
              />
              <button
                type="submit"
                className="text-xs font-bold text-green-400 hover:underline cursor-pointer"
              >
                UPDATE PASSWORD
              </button>
            </form>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="text-xs font-bold text-red-400 hover:underline cursor-pointer"
            >
              DELETE PERMANENTLY
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
