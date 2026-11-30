import { getSessionUser } from "@/lib/auth";
import { saveStoreSettings } from "@/lib/db";
import { clearGopaySessions } from "@/lib/gopay-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }

  const cleared = clearGopaySessions();
  await saveStoreSettings({
    gopayEnabled: false,
    gopayToken: "",
  });

  return Response.json({ ok: true, cleared });
}
