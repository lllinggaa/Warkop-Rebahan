import { redirect } from "next/navigation";
import { AutoRefresh } from "@/components/AutoRefresh";
import { UserDashboardClient } from "@/components/UserDashboardClient";
import { getSessionUser } from "@/lib/auth";
import { findUserById, getOrdersByUser } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSessionUser();
  if (!session) redirect("/login");
  if (session.role === "admin") redirect("/admin");

  const user = await findUserById(session.userId);
  if (!user) redirect("/login");

  const orders = await getOrdersByUser(session.userId);
  return (
    <>
      <AutoRefresh />
      <UserDashboardClient user={user} orders={orders} />
    </>
  );
}
