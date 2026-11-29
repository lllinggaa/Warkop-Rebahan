import { neon } from "@neondatabase/serverless";
import { cookies } from "next/headers";
import { decodeSignedPayload, encodeSignedPayload } from "./auth";
import {
  SEED_ORDERS,
  SEED_ORDER_ITEMS,
  SEED_PRODUCTS,
  SEED_USERS,
} from "./seed-data";
import type { CartItem, Order, OrderItem, Product, User, UserRole } from "./types";

const CART_COOKIE = "warkop_cart";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RowDataPacket = Record<string, any>;
interface ResultSetHeader {
  insertId: number;
  affectedRows: number;
}
interface Pool {
  query<T = RowDataPacket[]>(text: string, params?: unknown[]): Promise<[T]>;
}

interface MemoryStore {
  users: User[];
  products: Product[];
  orders: Order[];
  orderItems: OrderItem[];
  nextUserId: number;
  nextProductId: number;
  nextOrderId: number;
  nextOrderItemId: number;
  nextCartId: number;
}

const globalWithStore = globalThis as typeof globalThis & {
  __warkopStore?: MemoryStore;
  __neonPool?: Pool;
};

function getMemoryStore(): MemoryStore {
  if (!globalWithStore.__warkopStore) {
    globalWithStore.__warkopStore = {
      users: SEED_USERS.map((u) => ({ ...u })),
      products: SEED_PRODUCTS.map((p) => ({ ...p })),
      orders: SEED_ORDERS.map((o) => ({ ...o })),
      orderItems: SEED_ORDER_ITEMS.map((oi) => ({ ...oi })),
      nextUserId: 10,
      nextProductId: 31,
      nextOrderId: 58,
      nextOrderItemId: 28,
      nextCartId: 38,
    };
  }
  return globalWithStore.__warkopStore;
}

// Thin adapter that keeps the mysql2-style `pool.query(sql, params)` call shape
// while running against Neon Postgres: `?` placeholders become `$n`, INSERTs
// return `insertId`, and UPDATE/DELETE return `affectedRows`.
function createNeonPool(connectionString: string): Pool {
  const sql = neon(connectionString, { fullResults: true });
  return {
    async query<T = RowDataPacket[]>(text: string, params: unknown[] = []): Promise<[T]> {
      let index = 0;
      let pgText = text.replace(/\?/g, () => `$${++index}`);
      const command = text.trim().split(/\s+/)[0].toUpperCase();
      if (command === "INSERT" && !/returning/i.test(pgText)) {
        pgText += " RETURNING id";
      }
      const result = await sql.query(pgText, params);
      if (command === "INSERT" || command === "UPDATE" || command === "DELETE") {
        const header: ResultSetHeader = {
          insertId: Number(result.rows[0]?.id ?? 0),
          affectedRows: result.rowCount ?? 0,
        };
        return [header as T];
      }
      return [result.rows as T];
    },
  };
}

function getPool(): Pool | null {
  const uri = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!uri) return null;
  if (!globalWithStore.__neonPool) {
    globalWithStore.__neonPool = createNeonPool(uri);
  }
  return globalWithStore.__neonPool;
}

export function normalizeAssetPath(path: string | null | undefined, fallback: string): string {
  if (!path) return fallback;
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:") || path.startsWith("/")) {
    return path;
  }
  return "/" + path;
}

// ---------- Cookie Cart (serverless-safe fallback) ----------
async function readCookieCart(): Promise<CartItem[]> {
  const store = await cookies();
  const raw = store.get(CART_COOKIE)?.value;
  return decodeSignedPayload<CartItem[]>(raw) ?? [];
}

async function writeCookieCart(items: CartItem[]): Promise<void> {
  const store = await cookies();
  store.set(CART_COOKIE, encodeSignedPayload(items), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: Boolean(process.env.VERCEL),
    maxAge: 60 * 60 * 24 * 7,
  });
}

// ---------- Products ----------
export async function listProducts(filter?: string): Promise<Product[]> {
  const pool = getPool();
  if (pool) {
    const q = filter?.trim();
    const [rows] = q
      ? await pool.query<RowDataPacket[]>(
          "SELECT * FROM products WHERE name ILIKE ? OR category ILIKE ? ORDER BY id DESC",
          [`%${q}%`, `%${q}%`]
        )
      : await pool.query<RowDataPacket[]>("SELECT * FROM products ORDER BY id DESC");
    return rows.map((r) => ({
      id: Number(r.id),
      name: String(r.name),
      category: String(r.category ?? "Menu"),
      description: String(r.description ?? ""),
      price: Number(r.price),
      stock: Number(r.stock ?? 0),
      image: normalizeAssetPath(String(r.image ?? ""), "/product_images/index.png"),
      created_at: String(r.created_at ?? ""),
    }));
  }

  const mem = getMemoryStore();
  const q = filter?.trim().toLowerCase();
  const filtered = q
    ? mem.products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
    : mem.products;
  return [...filtered].sort((a, b) => b.id - a.id);
}

export async function getProductById(id: number): Promise<Product | null> {
  const pool = getPool();
  if (pool) {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM products WHERE id = ? LIMIT 1",
      [id]
    );
    if (!rows[0]) return null;
    const r = rows[0];
    return {
      id: Number(r.id),
      name: String(r.name),
      category: String(r.category ?? "Menu"),
      description: String(r.description ?? ""),
      price: Number(r.price),
      stock: Number(r.stock ?? 0),
      image: normalizeAssetPath(String(r.image ?? ""), "/product_images/index.png"),
      created_at: String(r.created_at ?? ""),
    };
  }
  return getMemoryStore().products.find((p) => p.id === id) ?? null;
}

export async function createProduct(input: {
  name: string;
  category: string;
  description: string;
  price: number;
  stock: number;
  image: string;
}): Promise<Product> {
  const pool = getPool();
  if (pool) {
    const [res] = await pool.query<ResultSetHeader>(
      "INSERT INTO products (name, category, description, price, stock, image) VALUES (?, ?, ?, ?, ?, ?)",
      [input.name, input.category, input.description, input.price, input.stock, input.image]
    );
    return {
      id: res.insertId,
      ...input,
      created_at: new Date().toISOString(),
    };
  }

  const mem = getMemoryStore();
  const product: Product = {
    id: mem.nextProductId++,
    ...input,
    created_at: new Date().toISOString(),
  };
  mem.products.push(product);
  return product;
}

export async function updateProduct(
  id: number,
  input: { category: string; price: number; stock: number }
): Promise<boolean> {
  const pool = getPool();
  if (pool) {
    const [res] = await pool.query<ResultSetHeader>(
      "UPDATE products SET category = ?, price = ?, stock = ? WHERE id = ?",
      [input.category, input.price, input.stock, id]
    );
    return res.affectedRows > 0;
  }

  const mem = getMemoryStore();
  const p = mem.products.find((item) => item.id === id);
  if (!p) return false;
  p.category = input.category;
  p.price = input.price;
  p.stock = input.stock;
  return true;
}

export async function deleteProduct(id: number): Promise<boolean> {
  const pool = getPool();
  if (pool) {
    const [res] = await pool.query<ResultSetHeader>(
      "DELETE FROM products WHERE id = ?",
      [id]
    );
    return res.affectedRows > 0;
  }

  const mem = getMemoryStore();
  const idx = mem.products.findIndex((p) => p.id === id);
  if (idx === -1) return false;
  mem.products.splice(idx, 1);
  return true;
}

// ---------- Users ----------
export async function findUserByEmailAndRole(
  email: string,
  role: UserRole
): Promise<User | null> {
  const pool = getPool();
  if (pool) {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM users WHERE LOWER(email) = LOWER(?) AND role = ? LIMIT 1",
      [email, role]
    );
    if (!rows[0]) return null;
    const r = rows[0];
    return {
      id: Number(r.id),
      full_name: String(r.full_name),
      email: String(r.email),
      password: String(r.password),
      role: r.role as UserRole,
      address: String(r.address ?? ""),
      profile_picture: normalizeAssetPath(
        String(r.profile_picture ?? ""),
        "/profile_picture/default.jpg"
      ),
      phone: String(r.phone ?? ""),
      created_at: String(r.created_at ?? ""),
    };
  }
  return (
    getMemoryStore().users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.role === role
    ) ?? null
  );
}

export async function findUserById(id: number): Promise<User | null> {
  const pool = getPool();
  if (pool) {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM users WHERE id = ? LIMIT 1",
      [id]
    );
    if (!rows[0]) return null;
    const r = rows[0];
    return {
      id: Number(r.id),
      full_name: String(r.full_name),
      email: String(r.email),
      password: String(r.password),
      role: r.role as UserRole,
      address: String(r.address ?? ""),
      profile_picture: normalizeAssetPath(
        String(r.profile_picture ?? ""),
        "/profile_picture/default.jpg"
      ),
      phone: String(r.phone ?? ""),
      created_at: String(r.created_at ?? ""),
    };
  }
  return getMemoryStore().users.find((u) => u.id === id) ?? null;
}

export async function createUser(input: {
  full_name: string;
  email: string;
  password: string;
  role: UserRole;
  address: string;
  phone: string;
}): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  const pool = getPool();
  if (pool) {
    try {
      const [res] = await pool.query<ResultSetHeader>(
        "INSERT INTO users (full_name, email, phone, address, password, role) VALUES (?, ?, ?, ?, ?, ?)",
        [
          input.full_name,
          input.email,
          input.phone,
          input.address,
          input.password,
          input.role,
        ]
      );
      return {
        ok: true,
        user: {
          id: res.insertId,
          ...input,
          profile_picture: "/profile_picture/default.jpg",
          created_at: new Date().toISOString(),
        },
      };
    } catch {
      return { ok: false, error: "Email sudah terdaftar atau tidak valid." };
    }
  }

  const mem = getMemoryStore();
  if (
    mem.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())
  ) {
    return { ok: false, error: "Email sudah terdaftar." };
  }
  const user: User = {
    id: mem.nextUserId++,
    ...input,
    profile_picture: "/profile_picture/default.jpg",
    created_at: new Date().toISOString(),
  };
  mem.users.push(user);
  return { ok: true, user };
}

export async function updateUserProfile(
  userId: number,
  input: {
    full_name: string;
    email: string;
    phone?: string;
    address?: string;
    profile_picture?: string;
  }
): Promise<boolean> {
  const pool = getPool();
  if (pool) {
    if (input.profile_picture) {
      const [res] = await pool.query<ResultSetHeader>(
        "UPDATE users SET full_name = ?, email = ?, phone = COALESCE(?, phone), address = COALESCE(?, address), profile_picture = ? WHERE id = ?",
        [
          input.full_name,
          input.email,
          input.phone ?? null,
          input.address ?? null,
          input.profile_picture,
          userId,
        ]
      );
      return res.affectedRows > 0;
    }
    const [res] = await pool.query<ResultSetHeader>(
      "UPDATE users SET full_name = ?, email = ?, phone = COALESCE(?, phone), address = COALESCE(?, address) WHERE id = ?",
      [
        input.full_name,
        input.email,
        input.phone ?? null,
        input.address ?? null,
        userId,
      ]
    );
    return res.affectedRows > 0;
  }

  const mem = getMemoryStore();
  const user = mem.users.find((u) => u.id === userId);
  if (!user) return false;
  user.full_name = input.full_name;
  user.email = input.email;
  if (input.phone !== undefined) user.phone = input.phone;
  if (input.address !== undefined) user.address = input.address;
  if (input.profile_picture) user.profile_picture = input.profile_picture;
  return true;
}

export async function updateUserPassword(
  userId: number,
  hashedPassword: string
): Promise<boolean> {
  const pool = getPool();
  if (pool) {
    const [res] = await pool.query<ResultSetHeader>(
      "UPDATE users SET password = ? WHERE id = ?",
      [hashedPassword, userId]
    );
    return res.affectedRows > 0;
  }
  const user = getMemoryStore().users.find((u) => u.id === userId);
  if (!user) return false;
  user.password = hashedPassword;
  return true;
}

export async function deleteUser(userId: number): Promise<boolean> {
  const pool = getPool();
  if (pool) {
    const [res] = await pool.query<ResultSetHeader>(
      "DELETE FROM users WHERE id = ?",
      [userId]
    );
    return res.affectedRows > 0;
  }
  const mem = getMemoryStore();
  const idx = mem.users.findIndex((u) => u.id === userId);
  if (idx === -1) return false;
  mem.users.splice(idx, 1);
  return true;
}

// ---------- Cart ----------
export async function getCartItems(userId: number): Promise<CartItem[]> {
  const pool = getPool();
  if (pool) {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM cart WHERE user_id = ?",
      [userId]
    );
    return rows.map((r) => ({
      id: Number(r.id),
      user_id: Number(r.user_id),
      product_name: String(r.product_name),
      product_price: Number(r.product_price),
      quantity: Number(r.quantity),
      created_at: String(r.created_at ?? ""),
    }));
  }
  const items = await readCookieCart();
  return items.filter((item) => item.user_id === userId);
}

export async function addToCart(
  userId: number,
  productId: number
): Promise<{ ok: boolean; error?: string }> {
  const product = await getProductById(productId);
  if (!product) return { ok: false, error: "Produk tidak ditemukan." };
  if (product.stock <= 0) return { ok: false, error: "Stok produk habis." };

  const unitPrice = product.price * 1000;
  const pool = getPool();
  if (pool) {
    const [existing] = await pool.query<RowDataPacket[]>(
      "SELECT id, quantity FROM cart WHERE user_id = ? AND product_name = ? LIMIT 1",
      [userId, product.name]
    );
    if (existing[0]) {
      await pool.query("UPDATE cart SET quantity = ? WHERE id = ?", [
        Number(existing[0].quantity) + 1,
        existing[0].id,
      ]);
    } else {
      await pool.query(
        "INSERT INTO cart (user_id, product_name, product_price, quantity) VALUES (?, ?, ?, 1)",
        [userId, product.name, unitPrice]
      );
    }
    return { ok: true };
  }

  const all = await readCookieCart();
  const existing = all.find(
    (c) => c.user_id === userId && c.product_name === product.name
  );
  if (existing) {
    existing.quantity += 1;
  } else {
    const mem = getMemoryStore();
    all.push({
      id: mem.nextCartId++,
      user_id: userId,
      product_name: product.name,
      product_price: unitPrice,
      quantity: 1,
      created_at: new Date().toISOString(),
    });
  }
  await writeCookieCart(all);
  return { ok: true };
}

export async function updateCartQuantity(
  userId: number,
  cartId: number,
  quantity: number
): Promise<void> {
  if (quantity <= 0) return;
  const pool = getPool();
  if (pool) {
    await pool.query(
      "UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?",
      [quantity, cartId, userId]
    );
    return;
  }
  const all = await readCookieCart();
  const item = all.find((c) => c.id === cartId && c.user_id === userId);
  if (item) {
    item.quantity = quantity;
    await writeCookieCart(all);
  }
}

export async function removeCartItem(
  userId: number,
  cartId: number
): Promise<void> {
  const pool = getPool();
  if (pool) {
    await pool.query("DELETE FROM cart WHERE id = ? AND user_id = ?", [
      cartId,
      userId,
    ]);
    return;
  }
  const all = await readCookieCart();
  await writeCookieCart(
    all.filter((c) => !(c.id === cartId && c.user_id === userId))
  );
}

export async function clearCart(userId: number): Promise<void> {
  const pool = getPool();
  if (pool) {
    await pool.query("DELETE FROM cart WHERE user_id = ?", [userId]);
    return;
  }
  const all = await readCookieCart();
  await writeCookieCart(all.filter((c) => c.user_id !== userId));
}

// ---------- Orders ----------
export async function placeOrder(
  userId: number,
  paymentMethod: string,
  address: string
): Promise<{ ok: true; orderId: number } | { ok: false; error: string }> {
  const items = await getCartItems(userId);
  if (items.length === 0) {
    return { ok: false, error: "Keranjang kosong!" };
  }

  const pool = getPool();
  if (pool) {
    let total = 0;
    for (const item of items) {
      const [pRows] = await pool.query<RowDataPacket[]>(
        "SELECT stock FROM products WHERE name = ? LIMIT 1",
        [item.product_name]
      );
      const stock = Number(pRows[0]?.stock ?? 0);
      if (item.quantity > stock) {
        return {
          ok: false,
          error: `Gagal! Stok produk ${item.product_name} tidak mencukupi (Sisa: ${stock}).`,
        };
      }
      total += item.product_price * item.quantity;
    }

    const [orderRes] = await pool.query<ResultSetHeader>(
      "INSERT INTO orders (user_id, total, status, payment_method, address) VALUES (?, ?, 'Pending', ?, ?)",
      [userId, total, paymentMethod, address]
    );
    const orderId = orderRes.insertId;
    for (const item of items) {
      await pool.query(
        "INSERT INTO order_items (order_id, product_name, product_price, quantity) VALUES (?, ?, ?, ?)",
        [orderId, item.product_name, item.product_price, item.quantity]
      );
      await pool.query(
        "UPDATE products SET stock = stock - ? WHERE name = ?",
        [item.quantity, item.product_name]
      );
    }
    await pool.query("DELETE FROM cart WHERE user_id = ?", [userId]);
    return { ok: true, orderId };
  }

  const mem = getMemoryStore();
  let total = 0;
  for (const item of items) {
    const product = mem.products.find((p) => p.name === item.product_name);
    const stock = product?.stock ?? 0;
    if (item.quantity > stock) {
      return {
        ok: false,
        error: `Gagal! Stok produk ${item.product_name} tidak mencukupi (Sisa: ${stock}).`,
      };
    }
    total += item.product_price * item.quantity;
  }

  const orderId = mem.nextOrderId++;
  mem.orders.push({
    id: orderId,
    user_id: userId,
    total,
    status: "Pending",
    payment_method: paymentMethod,
    address,
    created_at: new Date().toISOString(),
  });

  for (const item of items) {
    mem.orderItems.push({
      id: mem.nextOrderItemId++,
      order_id: orderId,
      product_name: item.product_name,
      product_price: item.product_price,
      quantity: item.quantity,
    });
    const product = mem.products.find((p) => p.name === item.product_name);
    if (product) product.stock = Math.max(0, product.stock - item.quantity);
  }

  await clearCart(userId);
  return { ok: true, orderId };
}

export async function getOrdersByUser(userId: number): Promise<Order[]> {
  const pool = getPool();
  if (pool) {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC",
      [userId]
    );
    return rows.map((r) => ({
      id: Number(r.id),
      user_id: Number(r.user_id),
      total: Number(r.total),
      status: String(r.status),
      payment_method: String(r.payment_method),
      address: String(r.address),
      created_at: String(r.created_at ?? ""),
    }));
  }

  return getMemoryStore()
    .orders.filter((o) => o.user_id === userId)
    .sort((a, b) => b.id - a.id);
}

export async function getOrderByIdForUser(
  orderId: number,
  userId: number
): Promise<Order | null> {
  const pool = getPool();
  if (pool) {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM orders WHERE id = ? AND user_id = ? LIMIT 1",
      [orderId, userId]
    );
    if (!rows[0]) return null;
    const r = rows[0];
    const [itemRows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM order_items WHERE order_id = ?",
      [orderId]
    );
    return {
      id: Number(r.id),
      user_id: Number(r.user_id),
      total: Number(r.total),
      status: String(r.status),
      payment_method: String(r.payment_method),
      address: String(r.address),
      created_at: String(r.created_at ?? ""),
      items: itemRows.map((i) => ({
        id: Number(i.id),
        order_id: Number(i.order_id),
        product_name: String(i.product_name),
        product_price: Number(i.product_price),
        quantity: Number(i.quantity),
      })),
    };
  }

  const mem = getMemoryStore();
  const order = mem.orders.find(
    (o) => o.id === orderId && o.user_id === userId
  );
  if (!order) return null;
  return {
    ...order,
    items: mem.orderItems.filter((i) => i.order_id === orderId),
  };
}

export async function listAllOrders(): Promise<Order[]> {
  const pool = getPool();
  if (pool) {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM orders ORDER BY id DESC"
    );
    const [itemRows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM order_items"
    );
    return rows.map((r) => ({
      id: Number(r.id),
      user_id: Number(r.user_id),
      total: Number(r.total),
      status: String(r.status),
      payment_method: String(r.payment_method),
      address: String(r.address),
      created_at: String(r.created_at ?? ""),
      items: itemRows
        .filter((i) => Number(i.order_id) === Number(r.id))
        .map((i) => ({
          id: Number(i.id),
          order_id: Number(i.order_id),
          product_name: String(i.product_name),
          product_price: Number(i.product_price),
          quantity: Number(i.quantity),
        })),
    }));
  }

  const mem = getMemoryStore();
  return [...mem.orders]
    .sort((a, b) => b.id - a.id)
    .map((o) => ({
      ...o,
      items: mem.orderItems.filter((i) => i.order_id === o.id),
    }));
}

export async function updateOrderStatus(
  orderId: number,
  status: string
): Promise<boolean> {
  const pool = getPool();
  if (pool) {
    const [res] = await pool.query<ResultSetHeader>(
      "UPDATE orders SET status = ? WHERE id = ?",
      [status, orderId]
    );
    return res.affectedRows > 0;
  }

  const order = getMemoryStore().orders.find((o) => o.id === orderId);
  if (!order) return false;
  order.status = status;
  return true;
}

export async function deleteOrder(orderId: number): Promise<boolean> {
  const pool = getPool();
  if (pool) {
    await pool.query("DELETE FROM order_items WHERE order_id = ?", [orderId]);
    const [res] = await pool.query<ResultSetHeader>(
      "DELETE FROM orders WHERE id = ?",
      [orderId]
    );
    return res.affectedRows > 0;
  }

  const mem = getMemoryStore();
  mem.orderItems = mem.orderItems.filter((i) => i.order_id !== orderId);
  const idx = mem.orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return false;
  mem.orders.splice(idx, 1);
  return true;
}
