import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(__dirname),
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      { source: "/index.php", destination: "/", permanent: false },
      { source: "/login.php", destination: "/login", permanent: false },
      { source: "/register.php", destination: "/register", permanent: false },
      { source: "/cart.php", destination: "/cart", permanent: false },
      { source: "/checkout.php", destination: "/checkout", permanent: false },
      { source: "/user_dashboard.php", destination: "/dashboard", permanent: false },
      { source: "/admin_dashboard.php", destination: "/admin", permanent: false },
      { source: "/view_orders.php", destination: "/admin/orders", permanent: false },
      { source: "/profile.php", destination: "/profile", permanent: false },
      { source: "/about.php", destination: "/about", permanent: false },
    ];
  },
};

export default nextConfig;
