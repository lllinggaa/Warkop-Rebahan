import { redirect } from "next/navigation";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { AutoRefresh } from "@/components/AutoRefresh";
import { getSessionUser } from "@/lib/auth";
import { getStorageMode, listAllOrders, listProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    redirect("/login");
  }

  const [products, orders] = await Promise.all([
    listProducts(),
    listAllOrders(),
  ]);

  return (
    <>
      <AutoRefresh />
      <AdminDashboardClient
        initialProducts={products}
        initialOrders={orders}
        storageMode={getStorageMode()}
      />
    </>
  );
}
