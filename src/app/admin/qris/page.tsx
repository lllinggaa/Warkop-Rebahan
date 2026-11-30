import { redirect } from "next/navigation";
import { AdminQrisSettingsClient } from "@/components/AdminQrisSettingsClient";
import { getSessionUser } from "@/lib/auth";
import { getStoreSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminQrisPage() {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    redirect("/login");
  }

  const settings = await getStoreSettings();
  return <AdminQrisSettingsClient initialSettings={settings} />;
}
