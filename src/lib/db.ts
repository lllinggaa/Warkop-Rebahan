import { neon } from "@neondatabase/serverless";
import mysql, { type Pool as MysqlPool, type RowDataPacket, type ResultSetHeader } from "mysql2/promise";
import { cookies } from "next/headers";
import { decodeSignedPayload, encodeSignedPayload } from "./auth";
import {
  DEFAULT_ADMIN_USER,
  SEED_ORDERS,
  SEED_ORDER_ITEMS,
  SEED_PRODUCTS,
  SEED_USERS,
} from "./seed-data";
import type {
  CartItem,
  Order,
  OrderItem,
  Product,
  PublicQrisConfig,
  StoreSettings,
  User,
  UserRole,
} from "./types";

const CART_COOKIE = "warkop_cart";
const USERS_COOKIE = "warkop_users";
const ORDERS_COOKIE = "warkop_orders";
const SETTINGS_COOKIE = "warkop_settings";

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  qrisStaticString: null,
  qrisImage: null,
  merchantName: "Warkop Rebahan",
  qrisNmid: "",
  gopayEnabled: false,
  gopayEmail: "",
  gopayPassword: "",
  gopayToken: "",
  gopayMerchantId: "",
};

export type StorageMode = "postgres" | "mysql" | "redis" | "cookie-fallback";

interface QueryPool {
  dialect: "postgres" | "mysql";
  query<T = RowDataPacket[]>(text: string, params?: unknown[]): Promise<[T]>;
}

interface PersistentStore {
  users: User[];
  products: Product[];
  orders: Order[];
  orderItems: OrderItem[];
  carts: CartItem[];
  settings: StoreSettings;
  nextUserId: number;
  nextProductId: number;
  nextOrderId: number;
  nextOrderItemId: number;
  nextCartId: number;
}

const globalWithStore = globalThis as typeof globalThis & {
  __warkopStore?: PersistentStore;
  __dbPool?: QueryPool;
  __dbSchemaReady?: Promise<void>;
};

function createInitialStore(): PersistentStore {
  return {
    users: SEED_USERS.map((u) => ({ ...u })),
    products: SEED_PRODUCTS.map((p) => ({ ...p })),
    orders: SEED_ORDERS.map((o) => ({ ...o })),
    orderItems: SEED_ORDER_ITEMS.map((oi) => ({ ...oi })),
    carts: [],
    settings: { ...DEFAULT_STORE_SETTINGS },
    nextUserId: 10,
    nextProductId: 31,
    nextOrderId: 58,
    nextOrderItemId: 28,
    nextCartId: 38,
  };
}

function getMemoryStore(): PersistentStore {
  if (!globalWithStore.__warkopStore) {
    globalWithStore.__warkopStore = createInitialStore();
  }
  return globalWithStore.__warkopStore;
}

function getPostgresUri(): string | null {
  const dbUrl = process.env.DATABASE_URL || "";
  if (dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://")) {
    return dbUrl;
  }
  const pgUrl = process.env.POSTGRES_URL || "";
  if (pgUrl.startsWith("postgres://") || pgUrl.startsWith("postgresql://")) {
    return pgUrl;
  }
  return null;
}

function hasMySqlConfig(): boolean {
  return Boolean(
    process.env.MYSQL_URL ||
      process.env.DATABASE_URL?.startsWith("mysql") ||
      process.env.MYSQL_HOST
  );
}

function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  if (url && token) {
    return { url: url.replace(/\/+$/, ""), token };
  }
  return null;
}

export function getStorageMode(): StorageMode {
  if (getPostgresUri()) return "postgres";
  if (hasMySqlConfig()) return "mysql";
  if (getRedisConfig()) return "redis";
  return "cookie-fallback";
}

function createNeonAdapter(connectionString: string): QueryPool {
  const sql = neon(connectionString, { fullResults: true });
  return {
    dialect: "postgres",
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
        } as ResultSetHeader;
        return [header as T];
      }
      return [result.rows as T];
    },
  };
}

function createMysqlAdapter(rawPool: MysqlPool): QueryPool {
  return {
    dialect: "mysql",
    async query<T = RowDataPacket[]>(text: string, params: unknown[] = []): Promise<[T]> {
      const [rows] = await rawPool.query(text, params);
      return [rows as T];
    },
  };
}

function getPool(): QueryPool | null {
  if (globalWithStore.__dbPool) return globalWithStore.__dbPool;

  const pgUri = getPostgresUri();
  if (pgUri) {
    globalWithStore.__dbPool = createNeonAdapter(pgUri);
    return globalWithStore.__dbPool;
  }

  if (hasMySqlConfig()) {
    const uri = process.env.MYSQL_URL || process.env.DATABASE_URL;
    let rawPool: MysqlPool;
    if (uri) {
      const needsSsl =
        process.env.MYSQL_SSL === "true" ||
        /tidbcloud|aivencloud|psdb\.cloud|railway/i.test(uri);
      rawPool =
        needsSsl && !/ssl=/i.test(uri)
          ? mysql.createPool({
              uri,
              ssl: { minVersion: "TLSv1.2", rejectUnauthorized: false },
              waitForConnections: true,
              connectionLimit: 5,
            })
          : mysql.createPool(uri);
    } else {
      rawPool = mysql.createPool({
        host: process.env.MYSQL_HOST || "localhost",
        port: Number(process.env.MYSQL_PORT || 3306),
        user: process.env.MYSQL_USER || "root",
        password: process.env.MYSQL_PASSWORD || "",
        database: process.env.MYSQL_DATABASE || "ecommerce",
        ssl:
          process.env.MYSQL_SSL === "true"
            ? { minVersion: "TLSv1.2", rejectUnauthorized: false }
            : undefined,
        waitForConnections: true,
        connectionLimit: 5,
      });
    }
    globalWithStore.__dbPool = createMysqlAdapter(rawPool);
    return globalWithStore.__dbPool;
  }

  return null;
}

async function ensurePostgresSchema(pgUri: string): Promise<void> {
  const sql = neon(pgUri);
  await sql.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      full_name VARCHAR(100) NOT NULL,
      email VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(10) NOT NULL DEFAULT 'user' CHECK (role IN ('admin','user')),
      address TEXT NOT NULL DEFAULT '',
      profile_picture VARCHAR(255) DEFAULT '/profile_picture/default.jpg',
      phone VARCHAR(20) NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await sql.query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      category VARCHAR(50),
      description TEXT NOT NULL DEFAULT '',
      price NUMERIC(10,2) NOT NULL,
      stock INT DEFAULT 0,
      image VARCHAR(255) NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await sql.query(`
    CREATE TABLE IF NOT EXISTS cart (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL,
      product_name VARCHAR(255) NOT NULL,
      product_price NUMERIC(10,2) NOT NULL,
      quantity INT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await sql.query(`CREATE INDEX IF NOT EXISTS cart_user_id_idx ON cart (user_id)`);
  await sql.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL,
      total NUMERIC(12,2) NOT NULL,
      status VARCHAR(50) NOT NULL,
      payment_method VARCHAR(50) NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await sql.query(`CREATE INDEX IF NOT EXISTS orders_user_id_idx ON orders (user_id)`);
  await sql.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INT NOT NULL,
      product_name VARCHAR(255) NOT NULL,
      product_price NUMERIC(12,2) NOT NULL,
      quantity INT NOT NULL
    )
  `);
  await sql.query(`CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items (order_id)`);
  await sql.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS merchant_tx_id VARCHAR(120)`);
  await sql.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS unique_code INT NOT NULL DEFAULT 0`);
  await sql.query(`
    CREATE TABLE IF NOT EXISTS store_settings (
      id INT PRIMARY KEY,
      data TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  const userRows = await sql.query(`SELECT COUNT(*)::int AS cnt FROM users`);
  if (Number(userRows[0]?.cnt ?? 0) === 0) {
    for (const u of SEED_USERS) {
      await sql.query(
        `INSERT INTO users (id, full_name, email, password, role, address, profile_picture, phone, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT DO NOTHING`,
        [u.id, u.full_name, u.email.toLowerCase(), u.password, u.role, u.address, u.profile_picture, u.phone, u.created_at]
      );
    }
  }
  await sql.query(
    `INSERT INTO users (full_name, email, password, role, address, profile_picture, phone, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password, role = 'admin'`,
    [
      DEFAULT_ADMIN_USER.full_name,
      DEFAULT_ADMIN_USER.email.toLowerCase(),
      DEFAULT_ADMIN_USER.password,
      "admin",
      DEFAULT_ADMIN_USER.address,
      DEFAULT_ADMIN_USER.profile_picture,
      DEFAULT_ADMIN_USER.phone,
      DEFAULT_ADMIN_USER.created_at,
    ]
  );

  const prodRows = await sql.query(`SELECT COUNT(*)::int AS cnt FROM products`);
  if (Number(prodRows[0]?.cnt ?? 0) === 0) {
    for (const p of SEED_PRODUCTS) {
      await sql.query(
        `INSERT INTO products (id, name, category, description, price, stock, image, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING`,
        [p.id, p.name, p.category, p.description, p.price, p.stock, p.image, p.created_at]
      );
    }
  }

  const orderRows = await sql.query(`SELECT COUNT(*)::int AS cnt FROM orders`);
  if (Number(orderRows[0]?.cnt ?? 0) === 0) {
    for (const o of SEED_ORDERS) {
      await sql.query(
        `INSERT INTO orders (id, user_id, total, status, payment_method, address, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING`,
        [o.id, o.user_id, o.total, o.status, o.payment_method, o.address, o.created_at]
      );
    }
    for (const i of SEED_ORDER_ITEMS) {
      await sql.query(
        `INSERT INTO order_items (id, order_id, product_name, product_price, quantity)
         VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING`,
        [i.id, i.order_id, i.product_name, i.product_price, i.quantity]
      );
    }
  }

  for (const table of ["users", "products", "cart", "orders", "order_items"]) {
    await sql.query(
      `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 0) + 1, false)`
    );
  }
}

async function ensureMySqlSchema(pool: QueryPool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(100) NOT NULL,
      email VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('admin','user') NOT NULL DEFAULT 'user',
      address TEXT NOT NULL,
      profile_picture VARCHAR(255) DEFAULT 'profile_picture/default.jpg',
      phone VARCHAR(20) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      category VARCHAR(50) DEFAULT NULL,
      description TEXT NOT NULL,
      price DECIMAL(10,2) NOT NULL,
      stock INT DEFAULT 0,
      image VARCHAR(255) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS cart (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      product_name VARCHAR(255) NOT NULL,
      product_price DECIMAL(10,2) NOT NULL,
      quantity INT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      total DECIMAL(10,2) NOT NULL,
      status VARCHAR(50) NOT NULL,
      payment_method VARCHAR(50) NOT NULL,
      address TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      order_id INT NOT NULL,
      product_name VARCHAR(255) NOT NULL,
      product_price DECIMAL(10,2) NOT NULL,
      quantity INT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS store_settings (
      id INT NOT NULL PRIMARY KEY,
      data LONGTEXT NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  try {
    await pool.query("ALTER TABLE orders ADD COLUMN merchant_tx_id VARCHAR(120) NULL");
  } catch {
    /* column already exists */
  }
  try {
    await pool.query("ALTER TABLE orders ADD COLUMN unique_code INT NOT NULL DEFAULT 0");
  } catch {
    /* column already exists */
  }

  const [userCountRows] = await pool.query<RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM users"
  );
  if (Number(userCountRows[0]?.cnt ?? 0) === 0) {
    for (const u of SEED_USERS) {
      await pool.query(
        "INSERT IGNORE INTO users (id, full_name, email, password, role, address, profile_picture, phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [
          u.id,
          u.full_name,
          u.email.toLowerCase(),
          u.password,
          u.role,
          u.address,
          u.profile_picture,
          u.phone,
        ]
      );
    }
  }
  await pool.query(
    "INSERT INTO users (full_name, email, password, role, address, profile_picture, phone) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE password = VALUES(password), role = 'admin'",
    [
      DEFAULT_ADMIN_USER.full_name,
      DEFAULT_ADMIN_USER.email.toLowerCase(),
      DEFAULT_ADMIN_USER.password,
      "admin",
      DEFAULT_ADMIN_USER.address,
      DEFAULT_ADMIN_USER.profile_picture,
      DEFAULT_ADMIN_USER.phone,
    ]
  );

  const [productCountRows] = await pool.query<RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM products"
  );
  if (Number(productCountRows[0]?.cnt ?? 0) === 0) {
    for (const p of SEED_PRODUCTS) {
      await pool.query(
        "INSERT IGNORE INTO products (id, name, category, description, price, stock, image) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [p.id, p.name, p.category, p.description, p.price, p.stock, p.image]
      );
    }
  }
}

async function getReadyPool(): Promise<QueryPool | null> {
  const pool = getPool();
  if (!pool) return null;

  if (!globalWithStore.__dbSchemaReady) {
    globalWithStore.__dbSchemaReady = (async () => {
      if (pool.dialect === "postgres") {
        const pgUri = getPostgresUri();
        if (pgUri) await ensurePostgresSchema(pgUri);
      } else {
        await ensureMySqlSchema(pool);
      }
    })().catch((err) => {
      globalWithStore.__dbSchemaReady = undefined;
      throw err;
    });
  }

  await globalWithStore.__dbSchemaReady;
  return pool;
}

// ---------- Redis / Upstash REST Store ----------
const REDIS_STORE_KEY = "warkop_rebahan:store:v1";

async function redisCommand<T = unknown>(command: unknown[]): Promise<T> {
  const cfg = getRedisConfig();
  if (!cfg) throw new Error("Redis is not configured");
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Redis REST error: ${res.status}`);
  }
  const data = (await res.json()) as { result: T; error?: string };
  if (data.error) throw new Error(data.error);
  return data.result;
}

async function readRedisStore(): Promise<PersistentStore> {
  const raw = await redisCommand<string | null>(["GET", REDIS_STORE_KEY]);
  if (!raw) {
    const initial = createInitialStore();
    await writeRedisStore(initial);
    return initial;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<PersistentStore>;
    const fallback = createInitialStore();
    const users = Array.isArray(parsed.users) ? parsed.users : fallback.users;
    const hasDefaultAdmin = users.some(
      (u) => u.email.toLowerCase() === DEFAULT_ADMIN_USER.email.toLowerCase()
    );
    const syncedUsers = hasDefaultAdmin
      ? users.map((u) =>
          u.email.toLowerCase() === DEFAULT_ADMIN_USER.email.toLowerCase()
            ? { ...u, password: DEFAULT_ADMIN_USER.password, role: "admin" as const }
            : u
        )
      : [...users, DEFAULT_ADMIN_USER];

    return {
      users: syncedUsers,
      products: Array.isArray(parsed.products) ? parsed.products : fallback.products,
      orders: Array.isArray(parsed.orders) ? parsed.orders : fallback.orders,
      orderItems: Array.isArray(parsed.orderItems) ? parsed.orderItems : fallback.orderItems,
      carts: Array.isArray(parsed.carts) ? parsed.carts : [],
      settings: parsed.settings
        ? { ...DEFAULT_STORE_SETTINGS, ...parsed.settings }
        : { ...DEFAULT_STORE_SETTINGS },
      nextUserId: Number(parsed.nextUserId || fallback.nextUserId),
      nextProductId: Number(parsed.nextProductId || fallback.nextProductId),
      nextOrderId: Number(parsed.nextOrderId || fallback.nextOrderId),
      nextOrderItemId: Number(parsed.nextOrderItemId || fallback.nextOrderItemId),
      nextCartId: Number(parsed.nextCartId || fallback.nextCartId),
    };
  } catch {
    const initial = createInitialStore();
    await writeRedisStore(initial);
    return initial;
  }
}

async function writeRedisStore(store: PersistentStore): Promise<void> {
  await redisCommand(["SET", REDIS_STORE_KEY, JSON.stringify(store)]);
}

export function normalizeAssetPath(path: string | null | undefined, fallback: string): string {
  if (!path) return fallback;
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:") || path.startsWith("/")) {
    return path;
  }
  return "/" + path;
}

// ---------- Cookie Persistence (serverless-safe fallback) ----------
function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: Boolean(process.env.VERCEL),
    maxAge: maxAgeSeconds,
  };
}

async function readCookieCart(): Promise<CartItem[]> {
  const store = await cookies();
  const raw = store.get(CART_COOKIE)?.value;
  return decodeSignedPayload<CartItem[]>(raw) ?? [];
}

async function writeCookieCart(items: CartItem[]): Promise<void> {
  const store = await cookies();
  store.set(CART_COOKIE, encodeSignedPayload(items), cookieOptions(60 * 60 * 24 * 7));
}

async function readCookieUsers(): Promise<User[]> {
  const store = await cookies();
  const raw = store.get(USERS_COOKIE)?.value;
  return decodeSignedPayload<User[]>(raw) ?? [];
}

async function writeCookieUsers(users: User[]): Promise<void> {
  const store = await cookies();
  const compact = users.slice(-8).map((u) => ({
    ...u,
    profile_picture: u.profile_picture.startsWith("data:")
      ? "/profile_picture/default.jpg"
      : u.profile_picture,
  }));
  store.set(USERS_COOKIE, encodeSignedPayload(compact), cookieOptions(60 * 60 * 24 * 30));
}

async function readCookieOrders(): Promise<Order[]> {
  const store = await cookies();
  const raw = store.get(ORDERS_COOKIE)?.value;
  return decodeSignedPayload<Order[]>(raw) ?? [];
}

async function writeCookieOrders(orders: Order[]): Promise<void> {
  const store = await cookies();
  const compact = orders.slice(-8);
  store.set(ORDERS_COOKIE, encodeSignedPayload(compact), cookieOptions(60 * 60 * 24 * 30));
}

async function readCookieSettings(): Promise<StoreSettings | null> {
  const store = await cookies();
  const raw = store.get(SETTINGS_COOKIE)?.value;
  const parsed = decodeSignedPayload<Partial<StoreSettings>>(raw);
  if (!parsed) return null;
  return { ...DEFAULT_STORE_SETTINGS, ...parsed };
}

async function writeCookieSettings(settings: StoreSettings): Promise<void> {
  const store = await cookies();
  const compact: StoreSettings = {
    ...settings,
    qrisImage:
      settings.qrisImage && settings.qrisImage.length > 1500
        ? null
        : settings.qrisImage,
  };
  store.set(SETTINGS_COOKIE, encodeSignedPayload(compact), cookieOptions(60 * 60 * 24 * 30));
}

async function getMergedFallbackUsers(): Promise<User[]> {
  const mem = getMemoryStore().users;
  const cookieUsers = await readCookieUsers();
  const byId = new Map<number, User>();
  for (const u of mem) byId.set(u.id, u);
  for (const u of cookieUsers) byId.set(u.id, u);
  return Array.from(byId.values());
}

async function getMergedFallbackOrders(): Promise<Order[]> {
  const mem = getMemoryStore();
  const cookieOrders = await readCookieOrders();
  const byId = new Map<number, Order>();
  for (const o of mem.orders) {
    byId.set(o.id, {
      ...o,
      items: o.items ?? mem.orderItems.filter((i) => i.order_id === o.id),
    });
  }
  for (const o of cookieOrders) {
    byId.set(o.id, o);
  }
  return Array.from(byId.values()).sort((a, b) => b.id - a.id);
}

// ---------- Products ----------
export async function listProducts(filter?: string): Promise<Product[]> {
  const pool = await getReadyPool();
  if (pool) {
    const q = filter?.trim();
    const op = pool.dialect === "postgres" ? "ILIKE" : "LIKE";
    const [rows] = q
      ? await pool.query<RowDataPacket[]>(
          `SELECT * FROM products WHERE name ${op} ? OR category ${op} ? ORDER BY id DESC`,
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

  const store = getRedisConfig() ? await readRedisStore() : getMemoryStore();
  const q = filter?.trim().toLowerCase();
  const filtered = q
    ? store.products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
    : store.products;
  return [...filtered].sort((a, b) => b.id - a.id);
}

export async function getProductById(id: number): Promise<Product | null> {
  const pool = await getReadyPool();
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
  const store = getRedisConfig() ? await readRedisStore() : getMemoryStore();
  return store.products.find((p) => p.id === id) ?? null;
}

export async function createProduct(input: {
  name: string;
  category: string;
  description: string;
  price: number;
  stock: number;
  image: string;
}): Promise<Product> {
  const pool = await getReadyPool();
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

  if (getRedisConfig()) {
    const store = await readRedisStore();
    const product: Product = {
      id: store.nextProductId++,
      ...input,
      created_at: new Date().toISOString(),
    };
    store.products.push(product);
    await writeRedisStore(store);
    return product;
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
  const pool = await getReadyPool();
  if (pool) {
    const [res] = await pool.query<ResultSetHeader>(
      "UPDATE products SET category = ?, price = ?, stock = ? WHERE id = ?",
      [input.category, input.price, input.stock, id]
    );
    return res.affectedRows > 0;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    const p = store.products.find((item) => item.id === id);
    if (!p) return false;
    p.category = input.category;
    p.price = input.price;
    p.stock = input.stock;
    await writeRedisStore(store);
    return true;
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
  const pool = await getReadyPool();
  if (pool) {
    const [res] = await pool.query<ResultSetHeader>(
      "DELETE FROM products WHERE id = ?",
      [id]
    );
    return res.affectedRows > 0;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    const idx = store.products.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    store.products.splice(idx, 1);
    await writeRedisStore(store);
    return true;
  }

  const mem = getMemoryStore();
  const idx = mem.products.findIndex((p) => p.id === id);
  if (idx === -1) return false;
  mem.products.splice(idx, 1);
  return true;
}

// ---------- Users ----------
function mapSqlUser(r: RowDataPacket): User {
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

export async function findUserByEmail(email: string): Promise<User | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const pool = await getReadyPool();
  if (pool) {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1",
      [normalizedEmail]
    );
    return rows[0] ? mapSqlUser(rows[0]) : null;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    return (
      store.users.find((u) => u.email.toLowerCase() === normalizedEmail) ?? null
    );
  }

  const users = await getMergedFallbackUsers();
  return users.find((u) => u.email.toLowerCase() === normalizedEmail) ?? null;
}

export async function findUserByEmailAndRole(
  email: string,
  role: UserRole
): Promise<User | null> {
  const user = await findUserByEmail(email);
  if (!user || user.role !== role) return null;
  return user;
}

export async function findUserById(id: number): Promise<User | null> {
  const pool = await getReadyPool();
  if (pool) {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM users WHERE id = ? LIMIT 1",
      [id]
    );
    return rows[0] ? mapSqlUser(rows[0]) : null;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    return store.users.find((u) => u.id === id) ?? null;
  }

  const users = await getMergedFallbackUsers();
  return users.find((u) => u.id === id) ?? null;
}

export async function createUser(input: {
  full_name: string;
  email: string;
  password: string;
  role: UserRole;
  address: string;
  phone: string;
}): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const pool = await getReadyPool();
  if (pool) {
    try {
      const [res] = await pool.query<ResultSetHeader>(
        "INSERT INTO users (full_name, email, phone, address, password, role) VALUES (?, ?, ?, ?, ?, ?)",
        [
          input.full_name,
          normalizedEmail,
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
          email: normalizedEmail,
          profile_picture: "/profile_picture/default.jpg",
          created_at: new Date().toISOString(),
        },
      };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "ER_DUP_ENTRY" || code === "23505") {
        return { ok: false, error: "Email sudah terdaftar." };
      }
      return { ok: false, error: "Gagal menyimpan akun ke database." };
    }
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { ok: false, error: "Email sudah terdaftar." };
    }
    const user: User = {
      id: store.nextUserId++,
      ...input,
      email: normalizedEmail,
      profile_picture: "/profile_picture/default.jpg",
      created_at: new Date().toISOString(),
    };
    store.users.push(user);
    await writeRedisStore(store);
    return { ok: true, user };
  }

  const existing = await getMergedFallbackUsers();
  if (existing.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return { ok: false, error: "Email sudah terdaftar." };
  }

  const mem = getMemoryStore();
  const maxId = existing.reduce((max, u) => Math.max(max, u.id), 9);
  const newId = Math.max(mem.nextUserId++, maxId + 1);
  const user: User = {
    id: newId,
    ...input,
    email: normalizedEmail,
    profile_picture: "/profile_picture/default.jpg",
    created_at: new Date().toISOString(),
  };
  mem.users.push(user);

  const cookieUsers = await readCookieUsers();
  await writeCookieUsers([...cookieUsers, user]);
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
  const normalizedEmail = input.email.trim().toLowerCase();
  const pool = await getReadyPool();
  if (pool) {
    if (input.profile_picture) {
      const [res] = await pool.query<ResultSetHeader>(
        "UPDATE users SET full_name = ?, email = ?, phone = COALESCE(?, phone), address = COALESCE(?, address), profile_picture = ? WHERE id = ?",
        [
          input.full_name,
          normalizedEmail,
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
        normalizedEmail,
        input.phone ?? null,
        input.address ?? null,
        userId,
      ]
    );
    return res.affectedRows > 0;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) return false;
    user.full_name = input.full_name;
    user.email = normalizedEmail;
    if (input.phone !== undefined) user.phone = input.phone;
    if (input.address !== undefined) user.address = input.address;
    if (input.profile_picture) user.profile_picture = input.profile_picture;
    await writeRedisStore(store);
    return true;
  }

  const users = await getMergedFallbackUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return false;

  const updated: User = {
    ...user,
    full_name: input.full_name,
    email: normalizedEmail,
    phone: input.phone !== undefined ? input.phone : user.phone,
    address: input.address !== undefined ? input.address : user.address,
    profile_picture: input.profile_picture || user.profile_picture,
  };

  const mem = getMemoryStore();
  const memIdx = mem.users.findIndex((u) => u.id === userId);
  if (memIdx >= 0) mem.users[memIdx] = updated;
  else mem.users.push(updated);

  const cookieUsers = await readCookieUsers();
  const filtered = cookieUsers.filter((u) => u.id !== userId);
  await writeCookieUsers([...filtered, updated]);
  return true;
}

export async function updateUserPassword(
  userId: number,
  hashedPassword: string
): Promise<boolean> {
  const pool = await getReadyPool();
  if (pool) {
    const [res] = await pool.query<ResultSetHeader>(
      "UPDATE users SET password = ? WHERE id = ?",
      [hashedPassword, userId]
    );
    return res.affectedRows > 0;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) return false;
    user.password = hashedPassword;
    await writeRedisStore(store);
    return true;
  }

  const users = await getMergedFallbackUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return false;

  const updated: User = { ...user, password: hashedPassword };
  const mem = getMemoryStore();
  const memIdx = mem.users.findIndex((u) => u.id === userId);
  if (memIdx >= 0) mem.users[memIdx] = updated;
  else mem.users.push(updated);

  const cookieUsers = await readCookieUsers();
  const filtered = cookieUsers.filter((u) => u.id !== userId);
  await writeCookieUsers([...filtered, updated]);
  return true;
}

export async function deleteUser(userId: number): Promise<boolean> {
  const pool = await getReadyPool();
  if (pool) {
    const [res] = await pool.query<ResultSetHeader>(
      "DELETE FROM users WHERE id = ?",
      [userId]
    );
    return res.affectedRows > 0;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    const idx = store.users.findIndex((u) => u.id === userId);
    if (idx === -1) return false;
    store.users.splice(idx, 1);
    await writeRedisStore(store);
    return true;
  }

  const mem = getMemoryStore();
  const idx = mem.users.findIndex((u) => u.id === userId);
  if (idx !== -1) mem.users.splice(idx, 1);

  const cookieUsers = await readCookieUsers();
  await writeCookieUsers(cookieUsers.filter((u) => u.id !== userId));
  return true;
}

// ---------- Cart ----------
export async function getCartItems(userId: number): Promise<CartItem[]> {
  const pool = await getReadyPool();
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

  if (getRedisConfig()) {
    const store = await readRedisStore();
    return store.carts.filter((item) => item.user_id === userId);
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

  const unitPrice = Math.round(product.price * 1000);
  const pool = await getReadyPool();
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

  if (getRedisConfig()) {
    const store = await readRedisStore();
    const existing = store.carts.find(
      (c) => c.user_id === userId && c.product_name === product.name
    );
    if (existing) {
      existing.quantity += 1;
    } else {
      store.carts.push({
        id: store.nextCartId++,
        user_id: userId,
        product_name: product.name,
        product_price: unitPrice,
        quantity: 1,
        created_at: new Date().toISOString(),
      });
    }
    await writeRedisStore(store);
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
    const maxCartId = all.reduce((m, c) => Math.max(m, c.id), 37);
    all.push({
      id: Math.max(mem.nextCartId++, maxCartId + 1),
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
  const pool = await getReadyPool();
  if (pool) {
    await pool.query(
      "UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?",
      [quantity, cartId, userId]
    );
    return;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    const item = store.carts.find((c) => c.id === cartId && c.user_id === userId);
    if (item) {
      item.quantity = quantity;
      await writeRedisStore(store);
    }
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
  const pool = await getReadyPool();
  if (pool) {
    await pool.query("DELETE FROM cart WHERE id = ? AND user_id = ?", [
      cartId,
      userId,
    ]);
    return;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    store.carts = store.carts.filter(
      (c) => !(c.id === cartId && c.user_id === userId)
    );
    await writeRedisStore(store);
    return;
  }

  const all = await readCookieCart();
  await writeCookieCart(
    all.filter((c) => !(c.id === cartId && c.user_id === userId))
  );
}

export async function clearCart(userId: number): Promise<void> {
  const pool = await getReadyPool();
  if (pool) {
    await pool.query("DELETE FROM cart WHERE user_id = ?", [userId]);
    return;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    store.carts = store.carts.filter((c) => c.user_id !== userId);
    await writeRedisStore(store);
    return;
  }

  const all = await readCookieCart();
  await writeCookieCart(all.filter((c) => c.user_id !== userId));
}

// ---------- Orders ----------
function pickUniqueQrisCode(baseTotal: number, activeTotals: Set<number>): number {
  const candidates: number[] = [];
  for (let code = 1; code <= 100; code++) {
    if (!activeTotals.has(baseTotal + code)) {
      candidates.push(code);
    }
  }
  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  return Math.floor(Math.random() * 100) + 1;
}

export async function placeOrder(
  userId: number,
  paymentMethod: string,
  address: string
): Promise<{ ok: true; orderId: number } | { ok: false; error: string }> {
  const items = await getCartItems(userId);
  if (items.length === 0) {
    return { ok: false, error: "Keranjang kosong!" };
  }

  const isQris = paymentMethod.trim().toUpperCase() === "QRIS";
  const initialStatus = isQris ? "Menunggu QRIS" : "Pending";

  const pool = await getReadyPool();
  if (pool) {
    let baseTotal = 0;
    for (const item of items) {
      const [pRows] = await pool.query<RowDataPacket[]>(
        "SELECT stock FROM products WHERE TRIM(name) = TRIM(?) LIMIT 1",
        [item.product_name]
      );
      const stock = Number(pRows[0]?.stock ?? 0);
      if (item.quantity > stock) {
        return {
          ok: false,
          error: `Gagal! Stok produk ${item.product_name} tidak mencukupi (Sisa: ${stock}).`,
        };
      }
      baseTotal += item.product_price * item.quantity;
    }

    let uniqueCode = 0;
    if (isQris) {
      const [activeRows] = await pool.query<RowDataPacket[]>(
        "SELECT total FROM orders WHERE status = 'Menunggu QRIS'"
      );
      const activeTotals = new Set(activeRows.map((r) => Number(r.total)));
      uniqueCode = pickUniqueQrisCode(baseTotal, activeTotals);
    }
    const total = baseTotal + uniqueCode;

    const [orderRes] = await pool.query<ResultSetHeader>(
      "INSERT INTO orders (user_id, total, unique_code, status, payment_method, address) VALUES (?, ?, ?, ?, ?, ?)",
      [userId, total, uniqueCode, initialStatus, paymentMethod, address]
    );
    const orderId = orderRes.insertId;
    for (const item of items) {
      await pool.query(
        "INSERT INTO order_items (order_id, product_name, product_price, quantity) VALUES (?, ?, ?, ?)",
        [orderId, item.product_name, item.product_price, item.quantity]
      );
      await pool.query(
        "UPDATE products SET stock = GREATEST(0, stock - ?) WHERE TRIM(name) = TRIM(?)",
        [item.quantity, item.product_name]
      );
    }
    await pool.query("DELETE FROM cart WHERE user_id = ?", [userId]);
    return { ok: true, orderId };
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    let baseTotal = 0;
    for (const item of items) {
      const product = store.products.find((p) => p.name === item.product_name);
      const stock = product?.stock ?? 0;
      if (item.quantity > stock) {
        return {
          ok: false,
          error: `Gagal! Stok produk ${item.product_name} tidak mencukupi (Sisa: ${stock}).`,
        };
      }
      baseTotal += item.product_price * item.quantity;
    }

    const activeTotals = new Set(
      store.orders
        .filter((o) => o.status === "Menunggu QRIS")
        .map((o) => Number(o.total))
    );
    const uniqueCode = isQris ? pickUniqueQrisCode(baseTotal, activeTotals) : 0;
    const total = baseTotal + uniqueCode;

    const orderId = store.nextOrderId++;
    store.orders.push({
      id: orderId,
      user_id: userId,
      total,
      unique_code: uniqueCode,
      status: initialStatus,
      payment_method: paymentMethod,
      address,
      created_at: new Date().toISOString(),
    });

    for (const item of items) {
      store.orderItems.push({
        id: store.nextOrderItemId++,
        order_id: orderId,
        product_name: item.product_name,
        product_price: item.product_price,
        quantity: item.quantity,
      });
      const product = store.products.find((p) => p.name === item.product_name);
      if (product) product.stock = Math.max(0, product.stock - item.quantity);
    }

    store.carts = store.carts.filter((c) => c.user_id !== userId);
    await writeRedisStore(store);
    return { ok: true, orderId };
  }

  const mem = getMemoryStore();
  let baseTotal = 0;
  for (const item of items) {
    const product = mem.products.find((p) => p.name === item.product_name);
    const stock = product?.stock ?? 0;
    if (item.quantity > stock) {
      return {
        ok: false,
        error: `Gagal! Stok produk ${item.product_name} tidak mencukupi (Sisa: ${stock}).`,
      };
    }
    baseTotal += item.product_price * item.quantity;
  }

  const existingOrders = await getMergedFallbackOrders();
  const activeTotals = new Set(
    existingOrders
      .filter((o) => o.status === "Menunggu QRIS")
      .map((o) => Number(o.total))
  );
  const uniqueCode = isQris ? pickUniqueQrisCode(baseTotal, activeTotals) : 0;
  const total = baseTotal + uniqueCode;

  const maxOrderId = existingOrders.reduce((max, o) => Math.max(max, o.id), 57);
  const orderId = Math.max(mem.nextOrderId++, maxOrderId + 1);
  const createdAt = new Date().toISOString();

  const orderItemsForOrder: OrderItem[] = [];
  for (const item of items) {
    const oi: OrderItem = {
      id: mem.nextOrderItemId++,
      order_id: orderId,
      product_name: item.product_name,
      product_price: item.product_price,
      quantity: item.quantity,
    };
    orderItemsForOrder.push(oi);
    mem.orderItems.push(oi);
    const product = mem.products.find((p) => p.name === item.product_name);
    if (product) product.stock = Math.max(0, product.stock - item.quantity);
  }

  const newOrder: Order = {
    id: orderId,
    user_id: userId,
    total,
    unique_code: uniqueCode,
    status: initialStatus,
    payment_method: paymentMethod,
    address,
    created_at: createdAt,
    items: orderItemsForOrder,
  };
  mem.orders.push(newOrder);

  const cookieOrders = await readCookieOrders();
  await writeCookieOrders([...cookieOrders, newOrder]);
  await clearCart(userId);
  return { ok: true, orderId };
}

export async function getOrdersByUser(userId: number): Promise<Order[]> {
  const pool = await getReadyPool();
  if (pool) {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC",
      [userId]
    );
    return rows.map((r) => ({
      id: Number(r.id),
      user_id: Number(r.user_id),
      total: Number(r.total),
      unique_code: r.unique_code != null ? Number(r.unique_code) : 0,
      status: String(r.status),
      payment_method: String(r.payment_method),
      address: String(r.address),
      created_at: String(r.created_at ?? ""),
    }));
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    return store.orders
      .filter((o) => o.user_id === userId)
      .sort((a, b) => b.id - a.id);
  }

  const orders = await getMergedFallbackOrders();
  return orders.filter((o) => o.user_id === userId);
}

export async function getOrderByIdForUser(
  orderId: number,
  userId: number
): Promise<Order | null> {
  const pool = await getReadyPool();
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
      unique_code: r.unique_code != null ? Number(r.unique_code) : 0,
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

  if (getRedisConfig()) {
    const store = await readRedisStore();
    const order = store.orders.find(
      (o) => o.id === orderId && o.user_id === userId
    );
    if (!order) return null;
    return {
      ...order,
      items: store.orderItems.filter((i) => i.order_id === orderId),
    };
  }

  const orders = await getMergedFallbackOrders();
  return orders.find((o) => o.id === orderId && o.user_id === userId) ?? null;
}

export async function listAllOrders(): Promise<Order[]> {
  const pool = await getReadyPool();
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

  if (getRedisConfig()) {
    const store = await readRedisStore();
    return [...store.orders]
      .sort((a, b) => b.id - a.id)
      .map((o) => ({
        ...o,
        items: store.orderItems.filter((i) => i.order_id === o.id),
      }));
  }

  return getMergedFallbackOrders();
}

export async function updateOrderStatus(
  orderId: number,
  status: string
): Promise<boolean> {
  const pool = await getReadyPool();
  if (pool) {
    const [res] = await pool.query<ResultSetHeader>(
      "UPDATE orders SET status = ? WHERE id = ?",
      [status, orderId]
    );
    return res.affectedRows > 0;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    const order = store.orders.find((o) => o.id === orderId);
    if (!order) return false;
    order.status = status;
    await writeRedisStore(store);
    return true;
  }

  const orders = await getMergedFallbackOrders();
  const target = orders.find((o) => o.id === orderId);
  if (!target) return false;
  target.status = status;

  const mem = getMemoryStore();
  const memOrder = mem.orders.find((o) => o.id === orderId);
  if (memOrder) memOrder.status = status;

  const cookieOrders = await readCookieOrders();
  const idx = cookieOrders.findIndex((o) => o.id === orderId);
  if (idx >= 0) {
    cookieOrders[idx] = { ...cookieOrders[idx], status };
    await writeCookieOrders(cookieOrders);
  } else {
    await writeCookieOrders([...cookieOrders, target]);
  }
  return true;
}

export async function deleteOrder(orderId: number): Promise<boolean> {
  const pool = await getReadyPool();
  if (pool) {
    await pool.query("DELETE FROM order_items WHERE order_id = ?", [orderId]);
    const [res] = await pool.query<ResultSetHeader>(
      "DELETE FROM orders WHERE id = ?",
      [orderId]
    );
    return res.affectedRows > 0;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    store.orderItems = store.orderItems.filter((i) => i.order_id !== orderId);
    const idx = store.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return false;
    store.orders.splice(idx, 1);
    await writeRedisStore(store);
    return true;
  }

  const mem = getMemoryStore();
  mem.orderItems = mem.orderItems.filter((i) => i.order_id !== orderId);
  const idx = mem.orders.findIndex((o) => o.id === orderId);
  if (idx !== -1) mem.orders.splice(idx, 1);

  const cookieOrders = await readCookieOrders();
  await writeCookieOrders(cookieOrders.filter((o) => o.id !== orderId));
  return true;
}

// ---------- Store Settings (QRIS & GoPay Merchant) ----------
export async function getStoreSettings(): Promise<StoreSettings> {
  const pool = await getReadyPool();
  if (pool) {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT data FROM store_settings WHERE id = 1 LIMIT 1"
    );
    if (!rows[0]?.data) return { ...DEFAULT_STORE_SETTINGS };
    try {
      const parsed = JSON.parse(String(rows[0].data)) as Partial<StoreSettings>;
      return { ...DEFAULT_STORE_SETTINGS, ...parsed };
    } catch {
      return { ...DEFAULT_STORE_SETTINGS };
    }
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    return { ...DEFAULT_STORE_SETTINGS, ...store.settings };
  }

  const fromCookie = await readCookieSettings();
  if (fromCookie) return fromCookie;
  return { ...DEFAULT_STORE_SETTINGS, ...getMemoryStore().settings };
}

export async function getPublicQrisConfig(): Promise<PublicQrisConfig> {
  const s = await getStoreSettings();
  return {
    qrisStaticString: s.qrisStaticString,
    merchantName: s.merchantName,
    qrisNmid: s.qrisNmid,
    gopayEnabled: s.gopayEnabled,
  };
}

export async function saveStoreSettings(
  next: Partial<StoreSettings>
): Promise<StoreSettings> {
  const current = await getStoreSettings();
  const merged: StoreSettings = { ...current, ...next };
  const payload = JSON.stringify(merged);

  const pool = await getReadyPool();
  if (pool) {
    if (pool.dialect === "postgres") {
      await pool.query(
        `INSERT INTO store_settings (id, data, updated_at) VALUES (1, ?, now())
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
        [payload]
      );
    } else {
      await pool.query(
        `INSERT INTO store_settings (id, data) VALUES (1, ?)
         ON DUPLICATE KEY UPDATE data = VALUES(data)`,
        [payload]
      );
    }
    return merged;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    store.settings = merged;
    await writeRedisStore(store);
    return merged;
  }

  getMemoryStore().settings = merged;
  await writeCookieSettings(merged);
  return merged;
}

export async function listUsedMerchantTxIds(): Promise<Set<string>> {
  const pool = await getReadyPool();
  if (pool) {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT merchant_tx_id FROM orders WHERE merchant_tx_id IS NOT NULL AND merchant_tx_id <> ''"
    );
    return new Set(rows.map((r) => String(r.merchant_tx_id)));
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    return new Set(
      store.orders
        .map((o) => o.merchant_tx_id)
        .filter((x): x is string => Boolean(x))
    );
  }

  const orders = await getMergedFallbackOrders();
  return new Set(
    orders
      .map((o) => o.merchant_tx_id)
      .filter((x): x is string => Boolean(x))
  );
}

export async function markOrderPaidByQris(
  orderId: number,
  merchantTxId: string
): Promise<boolean> {
  const pool = await getReadyPool();
  if (pool) {
    const [res] = await pool.query<ResultSetHeader>(
      "UPDATE orders SET status = 'Paid', merchant_tx_id = ? WHERE id = ?",
      [merchantTxId, orderId]
    );
    return res.affectedRows > 0;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    const order = store.orders.find((o) => o.id === orderId);
    if (!order) return false;
    order.status = "Paid";
    order.merchant_tx_id = merchantTxId;
    await writeRedisStore(store);
    return true;
  }

  const orders = await getMergedFallbackOrders();
  const target = orders.find((o) => o.id === orderId);
  if (!target) return false;
  target.status = "Paid";
  target.merchant_tx_id = merchantTxId;

  const mem = getMemoryStore();
  const memOrder = mem.orders.find((o) => o.id === orderId);
  if (memOrder) {
    memOrder.status = "Paid";
    memOrder.merchant_tx_id = merchantTxId;
  }

  const cookieOrders = await readCookieOrders();
  const idx = cookieOrders.findIndex((o) => o.id === orderId);
  if (idx >= 0) {
    cookieOrders[idx] = { ...cookieOrders[idx], status: "Paid", merchant_tx_id: merchantTxId };
    await writeCookieOrders(cookieOrders);
  } else {
    await writeCookieOrders([...cookieOrders, target]);
  }
  return true;
}

export async function cancelUnpaidOrderForUser(
  orderId: number,
  userId: number
): Promise<boolean> {
  const order = await getOrderByIdForUser(orderId, userId);
  if (!order || order.status !== "Menunggu QRIS") return false;

  const pool = await getReadyPool();
  if (pool) {
    const [res] = await pool.query<ResultSetHeader>(
      "UPDATE orders SET status = 'Cancelled' WHERE id = ? AND user_id = ? AND status = 'Menunggu QRIS'",
      [orderId, userId]
    );
    if (res.affectedRows > 0) {
      for (const item of order.items ?? []) {
        await pool.query(
          "UPDATE products SET stock = stock + ? WHERE TRIM(name) = TRIM(?)",
          [item.quantity, item.product_name]
        );
      }
      return true;
    }
    return false;
  }

  if (getRedisConfig()) {
    const store = await readRedisStore();
    const target = store.orders.find(
      (o) => o.id === orderId && o.user_id === userId && o.status === "Menunggu QRIS"
    );
    if (!target) return false;
    target.status = "Cancelled";
    for (const item of store.orderItems.filter((i) => i.order_id === orderId)) {
      const product = store.products.find((p) => p.name === item.product_name);
      if (product) product.stock += item.quantity;
    }
    await writeRedisStore(store);
    return true;
  }

  const mem = getMemoryStore();
  for (const item of order.items ?? []) {
    const product = mem.products.find((p) => p.name === item.product_name);
    if (product) product.stock += item.quantity;
  }
  return updateOrderStatus(orderId, "Cancelled");
}
