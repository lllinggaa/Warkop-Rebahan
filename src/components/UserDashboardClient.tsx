"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { WarkopLogo } from "@/components/WarkopLogo";
import type { Order, User } from "@/lib/types";

export function UserDashboardClient({
  user,
  orders,
  isGuest = false,
}: {
  user: User;
  orders: Order[];
  isGuest?: boolean;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(user.full_name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [address, setAddress] = useState(user.address);
  const [profilePic, setProfilePic] = useState<File | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const avatarSrc = user.profile_picture || "/profile_picture/default.jpg";

  async function handleProfileUpdate(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");
    const fd = new FormData();
    fd.append("full_name", fullName);
    fd.append("email", email);
    fd.append("phone", phone);
    fd.append("address", address);
    if (profilePic) fd.append("profile_pic", profilePic);

    const res = await fetch("/api/profile", { method: "PATCH", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Update failed.");
      return;
    }
    setMessage(data.message || "Profile updated successfully!");
    router.refresh();
  }

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "change_password",
        new_password: newPassword,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to update password.");
      return;
    }
    setNewPassword("");
    setMessage(data.message || "Password changed successfully!");
  }

  return (
    <div className="p-4 md:p-8 min-h-screen">
      <header className="nav-bar rounded-2xl px-6 py-4 flex justify-between items-center shadow-2xl max-w-6xl mx-auto mb-10">
        <WarkopLogo href="/" suffix={isGuest ? "ORDERS" : "USER"} />
        <div className="flex items-center gap-4">
          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-200 hover:text-green-400 transition-colors py-2 px-2 cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="w-4 h-4 text-green-400"
              aria-hidden="true"
            >
              <circle cx="8" cy="21" r="1" />
              <circle cx="19" cy="21" r="1" />
              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
            </svg>
            Cart
          </Link>
          <Link
            href="/"
            className="text-xs font-semibold uppercase tracking-wider text-gray-200 hover:text-green-400 transition-colors py-2 px-2 cursor-pointer"
          >
            Back to Shop
          </Link>
          {!isGuest ? (
            <a
              href="/api/auth/logout"
              className="text-xs font-semibold uppercase bg-red-600/15 text-red-400 border border-red-600/30 px-4 py-2 rounded-xl hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
            >
              Logout
            </a>
          ) : null}
        </div>
      </header>

      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {!isGuest ? (
          <div className="space-y-6">
            <div className="oled-card p-8 text-center border-t-4 border-green-500">
              <img
                src={avatarSrc}
                alt={user.full_name}
                className="w-32 h-32 rounded-2xl mx-auto object-cover border-2 border-green-500/40 shadow-2xl"
              />
              <h2 className="text-xl font-heading font-bold mt-6 uppercase tracking-tight">
                {user.full_name}
              </h2>
              <p className="text-green-400 text-xs mb-4 font-semibold">
                {user.email}
              </p>
              <span className="px-3 py-1 rounded-full bg-green-500/15 text-green-400 text-xs font-bold uppercase tracking-wider border border-green-500/30">
                Verified Customer
              </span>

              {message ? (
                <div className="mt-5 bg-green-500/15 text-green-300 text-xs py-3 px-4 rounded-xl font-semibold border border-green-500/30">
                  {message}
                </div>
              ) : null}
              {error ? (
                <div className="mt-5 bg-red-500/15 text-red-300 text-xs py-3 px-4 rounded-xl font-semibold border border-red-500/30">
                  {error}
                </div>
              ) : null}
            </div>

            <div className="oled-card p-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300 mb-4">
                Change Password
              </h3>
              <form onSubmit={handlePasswordUpdate} className="space-y-4">
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Set New Password"
                  required
                  className="w-full p-3.5 rounded-xl text-xs field-input"
                />
                <button
                  type="submit"
                  className="w-full bg-green-500/15 border border-green-500/30 text-green-400 hover:bg-green-500 hover:text-black py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Update Password
                </button>
              </form>
            </div>
          </div>
        ) : null}

        <div className={isGuest ? "lg:col-span-3 space-y-8" : "lg:col-span-2 space-y-8"}>
          {!isGuest ? (
            <div className="oled-card p-8">
              <h3 className="text-xs font-bold uppercase tracking-wider text-green-400 mb-6 border-b border-white/10 pb-4">
                Account Details
              </h3>
              <form
                onSubmit={handleProfileUpdate}
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                <div className="md:col-span-2 space-y-2">
                  <label className="text-xs uppercase text-gray-300 font-semibold">
                    Profile Picture
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setProfilePic(e.target.files?.[0] ?? null)}
                    className="w-full p-2 text-xs text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:uppercase file:bg-green-500/15 file:text-green-400 hover:file:bg-green-500 hover:file:text-black transition cursor-pointer"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs uppercase text-gray-300 font-semibold">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full p-3.5 rounded-xl text-sm field-input"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs uppercase text-gray-300 font-semibold">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full p-3.5 rounded-xl text-sm field-input"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs uppercase text-gray-300 font-semibold">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-3.5 rounded-xl text-sm field-input"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs uppercase text-gray-300 font-semibold">
                    Address
                  </label>
                  <textarea
                    rows={1}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full p-3.5 rounded-xl text-sm field-input"
                  />
                </div>

                <button
                  type="submit"
                  className="md:col-span-2 bg-green-500 text-black hover:bg-green-400 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Save Changes
                </button>
              </form>
            </div>
          ) : null}

          <div className="oled-card p-8">
            <h3 className="text-xs font-bold uppercase tracking-wider text-green-400 mb-6 border-b border-white/10 pb-4">
              Order History
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-xs uppercase text-gray-400 border-b border-white/10">
                    <th className="pb-4 px-2">Nomor Antrean</th>
                    <th className="pb-4">Amount</th>
                    <th className="pb-4">Method</th>
                    <th className="pb-4 text-right px-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {orders.length > 0 ? (
                    orders.map((order) => {
                      let badgeClass = "bg-gray-500/20 text-gray-300";
                      if (
                        order.status === "Pending" ||
                        order.status === "Menunggu QRIS"
                      )
                        badgeClass = "bg-yellow-500/20 text-yellow-400";
                      if (
                        order.status === "Ready To Pickup" ||
                        order.status === "Completed" ||
                        order.status === "Paid"
                      )
                        badgeClass = "bg-green-500/20 text-green-400";
                      if (order.status === "Cancelled")
                        badgeClass = "bg-red-500/20 text-red-400";

                      return (
                        <tr
                          key={order.id}
                          className="text-sm hover:bg-green-500/[0.03] transition-colors"
                        >
                          <td className="py-5 px-2 font-extrabold text-2xl text-green-400">
                            #{order.id}
                          </td>
                          <td className="py-5 font-semibold text-white">
                            Rp {order.total.toLocaleString("id-ID")}
                          </td>
                          <td className="py-5 text-xs font-semibold uppercase text-gray-300">
                            {order.payment_method.toUpperCase() === "COD"
                              ? "Cash"
                              : order.payment_method}
                          </td>
                          <td className="py-5 text-right px-2">
                            <div className="inline-flex items-center gap-2">
                              {order.status === "Menunggu QRIS" && (
                                <Link
                                  href={`/checkout?order_id=${order.id}`}
                                  className="px-3 py-1 rounded-lg text-xs font-bold uppercase bg-green-500 text-black hover:bg-green-400 transition-colors"
                                >
                                  Bayar QRIS
                                </Link>
                              )}
                              <span
                                className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${badgeClass}`}
                              >
                                {order.status}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-16 text-center text-sm text-gray-400"
                      >
                        No orders yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <footer className="text-center py-10 text-xs text-gray-400 mt-10">
        &copy; 2026 | WARKOP REBAHAN
      </footer>
    </div>
  );
}
