import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { deleteOrder, updateOrderStatus } from "@/lib/db";

export async function PATCH(req: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const orderId = Number(body.order_id);
  const status = String(body.status || "").trim();

  if (!Number.isFinite(orderId) || !status) {
    return NextResponse.json({ error: "Data order tidak valid." }, { status: 400 });
  }

  await updateOrderStatus(orderId, status);
  return NextResponse.json({
    ok: true,
    message: `Order #${orderId} updated to ${status}!`,
  });
}

export async function DELETE(req: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isFinite(id) || id <= 0) {
    return NextResponse.json({ error: "ID order tidak valid." }, { status: 400 });
  }

  await deleteOrder(id);
  return NextResponse.json({ ok: true });
}
