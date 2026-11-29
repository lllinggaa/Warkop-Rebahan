import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  addToCart,
  clearCart,
  getCartItems,
  removeCartItem,
  updateCartQuantity,
} from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const items = await getCartItems(user.userId);
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const productId = Number(body.productId);
  if (!Number.isFinite(productId) || productId <= 0) {
    return NextResponse.json({ error: "Produk tidak valid." }, { status: 400 });
  }
  const res = await addToCart(user.userId, productId);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const cartId = Number(body.cartId);
  const quantity = Number(body.quantity);
  if (!Number.isFinite(cartId) || !Number.isFinite(quantity) || quantity <= 0) {
    return NextResponse.json({ error: "Jumlah tidak valid." }, { status: 400 });
  }
  await updateCartQuantity(user.userId, cartId, quantity);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action");
  if (action === "clear") {
    await clearCart(user.userId);
    return NextResponse.json({ ok: true });
  }
  const cartId = Number(searchParams.get("id"));
  if (!Number.isFinite(cartId) || cartId <= 0) {
    return NextResponse.json({ error: "Item tidak valid." }, { status: 400 });
  }
  await removeCartItem(user.userId, cartId);
  return NextResponse.json({ ok: true });
}
