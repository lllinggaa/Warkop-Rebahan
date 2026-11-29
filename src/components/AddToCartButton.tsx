"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AddToCartButton({ productId }: { productId: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleAdd() {
    setLoading(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.ok) {
        router.push("/cart");
        router.refresh();
      } else {
        const data = await res.json();
        alert(data.error || "Gagal menambahkan ke keranjang.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={loading}
      className="block w-full py-2.5 px-3 bg-green-500 text-black rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-green-400 transition-colors shadow-md shadow-green-500/15 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
    >
      {loading ? "Adding..." : "Add to Cart"}
    </button>
  );
}
