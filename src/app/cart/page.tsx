import { redirect } from "next/navigation";
import { CartClient } from "@/components/CartClient";
import { getSessionUser } from "@/lib/auth";
import { getCartItems } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const session = await getSessionUser();
  if (!session) {
    redirect("/login");
  }
  const items = await getCartItems(session.userId);
  return <CartClient initialItems={items} />;
}
