import { redirect } from "next/navigation";
import { AdminOrdersClient } from "@/components/AdminOrdersClient";
import { AutoRefresh } from "@/components/AutoRefresh";
import { getSessionUser } from "@/lib/auth";
import { getStorageMode, listAllOrders } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    redirect("/login");
  }

  const orders = await listAllOrders();

  const bucket = new Map<string, number>();
  for (const order of orders) {
    const dt = new Date(order.created_at);
    const label = Number.isNaN(dt.getTime())
      ? "Unknown"
      : dt.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    bucket.set(label, (bucket.get(label) ?? 0) + 1);
  }
  const monthlyData = Array.from(bucket.entries()).map(([label, count]) => ({
    label,
    count,
  }));

  return (
    <>
      <AutoRefresh />
      <AdminOrdersClient
        initialOrders={orders}
        monthlyData={monthlyData}
        storageMode={getStorageMode()}
      />
    </>
  );
}
