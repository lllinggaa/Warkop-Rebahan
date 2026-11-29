import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createProduct, deleteProduct, updateProduct } from "@/lib/db";
import { saveUploadedImage } from "@/lib/upload";

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const formData = await req.formData();
  const name = String(formData.get("product_name") || "").trim();
  const category = String(formData.get("category") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const price = Number(formData.get("price"));
  const stock = Number(formData.get("stock"));
  const file = formData.get("image");

  if (!name || !category || !description || !Number.isFinite(price) || !Number.isFinite(stock)) {
    return NextResponse.json({ error: "Data produk belum lengkap." }, { status: 400 });
  }

  let imageUrl = "/product_images/index.png";
  if (file instanceof File && file.size > 0) {
    const saved = await saveUploadedImage(file, "product_images", "prod");
    if (!saved.ok) {
      return NextResponse.json({ error: saved.error }, { status: 400 });
    }
    imageUrl = saved.url;
  }

  const product = await createProduct({
    name,
    category,
    description,
    price,
    stock,
    image: imageUrl,
  });

  return NextResponse.json({ ok: true, product });
}

export async function PATCH(req: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const id = Number(body.product_id);
  const category = String(body.category || "").trim();
  const price = Number(body.price);
  const stock = Number(body.stock);

  if (!Number.isFinite(id) || !category || !Number.isFinite(price) || !Number.isFinite(stock)) {
    return NextResponse.json({ error: "Data update produk tidak valid." }, { status: 400 });
  }

  await updateProduct(id, { category, price, stock });
  return NextResponse.json({ ok: true, message: "Product updated!" });
}

export async function DELETE(req: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isFinite(id) || id <= 0) {
    return NextResponse.json({ error: "ID produk tidak valid." }, { status: 400 });
  }
  await deleteProduct(id);
  return NextResponse.json({ ok: true });
}
