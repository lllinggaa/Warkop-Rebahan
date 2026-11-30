import type { Order, OrderItem, Product, User } from "./types";

export const DEFAULT_ADMIN_USER: User = {
  id: 9,
  full_name: "Admin Warkop",
  email: "admin@gmail.com",
  password:
    "$2a$10$0V2pD/xcgThnUneywYVi/efbz7deytDrL5DE9odaxIAnvl6gXeseC",
  role: "admin",
  address: "Warkop Rebahan",
  profile_picture: "/profile_picture/default.jpg",
  phone: "088",
  created_at: "2026-04-01T16:34:03.000Z",
};

export const SEED_USERS: User[] = [
  {
    id: 8,
    full_name: "lingga",
    email: "user@gmail.com",
    password:
      "$2y$10$x.9SSVqGNFC6LQP.4hxEXesO4aOvUYksBTSEv6nTiw0q4OxYpBN82",
    role: "user",
    address: "jakarta",
    profile_picture: "/uploads/user_8_1775061397.png",
    phone: "23298293",
    created_at: "2026-04-01T15:00:17.000Z",
  },
  DEFAULT_ADMIN_USER,
];

export const SEED_PRODUCTS: Product[] = [
  {
    id: 19,
    name: "Ayam Geprek Pedes GILAKKK",
    category: "MakananBerat",
    description:
      "Tersedia bagian dada kanan dan kiri, paha atas kanan dan kiri, paha bawah kanan dan kiri, sayap kanan, kepala juga ada kalo mau.",
    price: 15,
    stock: 0,
    image:
      "/product_images/1795888689_Gemini_Generated_Image_ojtxm3ojtxm3ojtx.jpg",
    created_at: "2026-11-28T17:58:09.000Z",
  },
  {
    id: 20,
    name: "Ayam Lava Asli dari Gunung Krakatau",
    category: "MakananBerat",
    description: "dada, paha, sayap. jangan lupa tulis di notes",
    price: 15,
    stock: 69,
    image:
      "/product_images/1795888774_Gemini_Generated_Image_ez1r19ez1r19ez1r.jpg",
    created_at: "2026-11-28T17:59:34.000Z",
  },
  {
    id: 21,
    name: "Chicken Katsu",
    category: "MakananBerat",
    description: "macem macem dah pokonya",
    price: 15,
    stock: 20,
    image:
      "/product_images/1795888827_Gemini_Generated_Image_wsz80rwsz80rwsz8.jpg",
    created_at: "2026-11-28T18:00:27.000Z",
  },
  {
    id: 22,
    name: "Mi Instan",
    category: "MiInstan",
    description: "Ada semua varian rasa. jangan lupa isi di notes",
    price: 10,
    stock: 1000,
    image:
      "/product_images/1795888883_Gemini_Generated_Image_v2d8oov2d8oov2d8.jpg",
    created_at: "2026-11-28T18:01:23.000Z",
  },
  {
    id: 23,
    name: "Perkopian",
    category: "Minuman",
    description: "jangan lupa tulis di notes untuk varian rasanya",
    price: 5,
    stock: 29,
    image:
      "/product_images/1795920939_Gemini_Generated_Image_o3xicko3xicko3xi.jpg",
    created_at: "2026-11-29T02:55:39.000Z",
  },
  {
    id: 24,
    name: "PerTeajus-an",
    category: "Minuman",
    description: "jangan lupa tulis di notes untuk varian rasanya",
    price: 5,
    stock: 17,
    image:
      "/product_images/1795921041_Gemini_Generated_Image_xbo3e2xbo3e2xbo3.jpg",
    created_at: "2026-11-29T02:57:21.000Z",
  },
  {
    id: 25,
    name: "PerNutrisari-an",
    category: "Minuman",
    description: "jangan lupa tulis di notes untuk varian rasanya",
    price: 5,
    stock: 20,
    image:
      "/product_images/1795921113_Gemini_Generated_Image_hvaggahvaggahvag.jpg",
    created_at: "2026-11-29T02:58:33.000Z",
  },
  {
    id: 27,
    name: "Indomie",
    category: "MiInstan",
    description: "jangan lupa tulis di notes untuk varian rasanya",
    price: 10,
    stock: 17,
    image:
      "/product_images/1795921272_Gemini_Generated_Image_d4q24hd4q24hd4q2.jpg",
    created_at: "2026-11-29T03:01:12.000Z",
  },
  {
    id: 28,
    name: "Mie Sedaap",
    category: "MiInstan",
    description: "jangan lupa tulis di notes untuk varian rasanya",
    price: 10,
    stock: 20,
    image:
      "/product_images/1795921434_Gemini_Generated_Image_eo9fwleo9fwleo9f.jpg",
    created_at: "2026-11-29T03:03:54.000Z",
  },
  {
    id: 29,
    name: "Pop Mie",
    category: "MiInstan",
    description: "jangan lupa tulis di notes untuk varian rasanya",
    price: 9,
    stock: 20,
    image:
      "/product_images/1795921511_Gemini_Generated_Image_7f9iyq7f9iyq7f9i.jpg",
    created_at: "2026-11-29T03:05:11.000Z",
  },
  {
    id: 30,
    name: "PerTeh-an",
    category: "Minuman",
    description: "jangan lupa tulis di notes untuk varian rasanya",
    price: 5,
    stock: 18,
    image:
      "/product_images/1795921673_Gemini_Generated_Image_uvvd02uvvd02uvvd.jpg",
    created_at: "2026-11-29T03:07:53.000Z",
  },
];

export const SEED_ORDERS: Order[] = [
  {
    id: 51,
    user_id: 8,
    total: 5000,
    status: "Completed",
    payment_method: "COD",
    address: "panassss",
    created_at: "2026-11-29T03:21:04.000Z",
  },
  {
    id: 52,
    user_id: 8,
    total: 5000,
    status: "Completed",
    payment_method: "COD",
    address: "panassssssss",
    created_at: "2026-11-29T03:24:01.000Z",
  },
  {
    id: 53,
    user_id: 8,
    total: 30000,
    status: "Completed",
    payment_method: "COD",
    address: "paha atas sebelah kanan",
    created_at: "2026-11-29T03:25:41.000Z",
  },
  {
    id: 54,
    user_id: 8,
    total: 5000,
    status: "Ready To Pickup",
    payment_method: "COD",
    address: "es gulbat",
    created_at: "2026-11-29T03:26:29.000Z",
  },
  {
    id: 55,
    user_id: 8,
    total: 15000,
    status: "Ready To Pickup",
    payment_method: "Bank Transfer",
    address: "paha kanan",
    created_at: "2026-11-29T03:46:12.000Z",
  },
  {
    id: 56,
    user_id: 8,
    total: 40000,
    status: "Ready To Pickup",
    payment_method: "COD",
    address: "gulbat es",
    created_at: "2026-11-29T04:23:37.000Z",
  },
  {
    id: 57,
    user_id: 8,
    total: 35000,
    status: "Pending",
    payment_method: "COD",
    address: "nescafe",
    created_at: "2026-11-29T05:36:45.000Z",
  },
];

export const SEED_ORDER_ITEMS: OrderItem[] = [
  { id: 19, order_id: 51, product_name: "PerTeh-an", product_price: 5000, quantity: 1 },
  { id: 20, order_id: 52, product_name: "PerTeh-an", product_price: 5000, quantity: 1 },
  { id: 21, order_id: 53, product_name: "Ayam Geprek Pedes GILAKKK", product_price: 15000, quantity: 2 },
  { id: 22, order_id: 54, product_name: "PerTeajus-an", product_price: 5000, quantity: 1 },
  { id: 23, order_id: 55, product_name: "Ayam Lava Asli dari Gunung Krakatau", product_price: 15000, quantity: 1 },
  { id: 24, order_id: 56, product_name: "Ayam Geprek Pedes GILAKKK", product_price: 15000, quantity: 2 },
  { id: 25, order_id: 56, product_name: "PerTeajus-an", product_price: 5000, quantity: 2 },
  { id: 26, order_id: 57, product_name: "Perkopian", product_price: 5000, quantity: 1 },
  { id: 27, order_id: 57, product_name: "Indomie", product_price: 10000, quantity: 3 },
];
