export type UserRole = "user" | "admin";

export interface User {
  id: number;
  full_name: string;
  email: string;
  password: string;
  role: UserRole;
  address: string;
  profile_picture: string;
  phone: string;
  created_at: string;
}

export interface SessionUser {
  userId: number;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface Product {
  id: number;
  name: string;
  category: string;
  description: string;
  price: number; // Stored in thousands (e.g., 15 => Rp 15.000), matching ecommerce.sql
  stock: number;
  image: string;
  created_at: string;
}

export interface CartItem {
  id: number;
  user_id: number;
  product_name: string;
  product_price: number; // Full IDR price (e.g., 15000)
  quantity: number;
  created_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_name: string;
  product_price: number;
  quantity: number;
}

export interface Order {
  id: number;
  user_id: number;
  total: number;
  status: string;
  payment_method: string;
  address: string;
  created_at: string;
  merchant_tx_id?: string | null;
  unique_code?: number;
  items?: OrderItem[];
}

export interface StoreSettings {
  qrisStaticString: string | null;
  qrisImage: string | null;
  merchantName: string;
  qrisNmid: string;
  gopayEnabled: boolean;
  gopayEmail: string;
  gopayPassword: string;
  gopayToken: string;
  gopayMerchantId: string;
}

export type PublicQrisConfig = Pick<
  StoreSettings,
  "qrisStaticString" | "merchantName" | "qrisNmid" | "gopayEnabled"
>;
