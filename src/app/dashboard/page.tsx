import { redirect } from "next/navigation";
import { AutoRefresh } from "@/components/AutoRefresh";
import { UserDashboardClient } from "@/components/UserDashboardClient";
import { getBuyerId, getSessionUser } from "@/lib/auth";
import { findUserById, getOrdersByUser } from "@/lib/db";
import type { User } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSessionUser();
  if (session?.role === "admin") redirect("/admin");

  const viewerId = await getBuyerId();
  const dbUser = session ? await findUserById(session.userId) : null;
  const isGuest = !dbUser;

  const user: User = dbUser ?? {
    id: viewerId ?? 0,
    full_name: "Pembeli Warkop",
    email: "",
    password: "",
    role: "user",
    address: "",
    profile_picture: "/profile_picture/default.jpg",
    phone: "",
    created_at: "",
  };

  const orders = viewerId ? await getOrdersByUser(viewerId) : [];
  return (
    <>
      <AutoRefresh />
      <UserDashboardClient user={user} orders={orders} isGuest={isGuest} />
    </>
  );
}
