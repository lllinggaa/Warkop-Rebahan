import { neon } from "@neondatabase/serverless";
import {
  SEED_ORDERS,
  SEED_ORDER_ITEMS,
  SEED_PRODUCTS,
  SEED_USERS,
} from "../src/lib/seed-data";

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const sql = neon(url);

async function main() {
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
    )`);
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
    )`);
  await sql.query(`
    CREATE TABLE IF NOT EXISTS cart (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL,
      product_name VARCHAR(255) NOT NULL,
      product_price NUMERIC(10,2) NOT NULL,
      quantity INT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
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
    )`);
  await sql.query(`CREATE INDEX IF NOT EXISTS orders_user_id_idx ON orders (user_id)`);
  await sql.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INT NOT NULL,
      product_name VARCHAR(255) NOT NULL,
      product_price NUMERIC(12,2) NOT NULL,
      quantity INT NOT NULL
    )`);
  await sql.query(`CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items (order_id)`);

  for (const u of SEED_USERS) {
    await sql.query(
      `INSERT INTO users (id, full_name, email, password, role, address, profile_picture, phone, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT DO NOTHING`,
      [u.id, u.full_name, u.email, u.password, u.role, u.address, u.profile_picture, u.phone, u.created_at]
    );
  }
  for (const p of SEED_PRODUCTS) {
    await sql.query(
      `INSERT INTO products (id, name, category, description, price, stock, image, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING`,
      [p.id, p.name, p.category, p.description, p.price, p.stock, p.image, p.created_at]
    );
  }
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

  for (const table of ["users", "products", "cart", "orders", "order_items"]) {
    await sql.query(
      `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 0) + 1, false)`
    );
  }

  const counts = await sql.query(
    `SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM products) AS products, (SELECT COUNT(*) FROM orders) AS orders`
  );
  console.log("Database ready:", counts[0]);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
