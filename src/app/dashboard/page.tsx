import { redirect } from "next/navigation";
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
  return <UserDashboardClient user={user} orders={orders} />;
}
