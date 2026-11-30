import { redirect } from "next/navigation";
import { CartClient } from "@/components/CartClient";
import { getBuyerId, getSessionUser } from "@/lib/auth";
import { getCartItems } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const session = await getSessionUser();
  if (session?.role === "admin") {
    redirect("/admin");
  }
  const buyerId = await getBuyerId();
  const items = buyerId ? await getCartItems(buyerId) : [];
  return <CartClient initialItems={items} isGuest={!session} />;
}
