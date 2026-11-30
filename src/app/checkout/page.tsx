import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getOrderByIdForUser, getPublicQrisConfig } from "@/lib/db";
import { QrisCheckoutClient } from "@/components/QrisCheckoutClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string }>;
}) {
  const session = await getSessionUser();
  if (!session) {
    redirect("/login");
  }

  const params = await searchParams;
  const orderId = Number(params.order_id || 0);
  const order =
    orderId > 0 ? await getOrderByIdForUser(orderId, session.userId) : null;

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full oled-card p-8 text-center">
          <h1 className="text-xl font-heading font-bold text-white mb-2">
            Order tidak ditemukan
          </h1>
          <p className="text-xs text-gray-400 mb-6">
            ID Order tidak valid atau tidak dimiliki akun ini.
          </p>
          <Link
            href="/"
            className="inline-block bg-green-500 text-black font-bold px-6 py-3 rounded-xl text-xs uppercase tracking-wider hover:bg-green-400 transition-colors"
          >
            Kembali ke Menu
          </Link>
        </div>
      </div>
    );
  }

  if (order.payment_method.toUpperCase() === "QRIS") {
    const qrisConfig = await getPublicQrisConfig();
    return <QrisCheckoutClient initialOrder={order} qrisConfig={qrisConfig} />;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full oled-card p-8 shadow-2xl relative overflow-hidden">
        <div className="text-center mb-10">
          <div className="bg-green-500/20 text-green-400 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-10 w-10"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-heading font-bold text-white tracking-tight">
            Payment Received!
          </h2>
          <p className="text-gray-400 text-xs uppercase tracking-widest mt-2">
            Order Confirmed
          </p>
        </div>

        <div className="space-y-4 mb-8">
          <div className="flex justify-between items-center">
            <span className="text-gray-300 font-medium text-base">
              Nomor Antrean
            </span>
            <span className="font-mono text-green-400 font-extrabold text-xl tracking-wide">
              #{order.id}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-400 font-medium">Method</span>
            <span className="text-white font-semibold uppercase tracking-wider">
              {order.payment_method}
            </span>
          </div>
          <div className="flex justify-between items-start text-sm">
            <span className="text-gray-400 font-medium">Notes</span>
            <span className="text-white font-semibold text-right max-w-[180px] leading-relaxed">
              {order.address}
            </span>
          </div>
        </div>

        <div className="border-b-2 border-dashed border-white/15 mb-8" />

        <div className="space-y-4 mb-8">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
            Purchased Items
          </h3>
          {(order.items ?? []).map((item) => (
            <div
              key={item.id}
              className="flex justify-between items-center text-sm"
            >
              <div className="flex flex-col">
                <span className="text-white font-medium">
                  {item.product_name}
                </span>
                <span className="text-gray-400 text-xs">
                  Qty: {item.quantity}
                </span>
              </div>
              <span className="text-white font-mono text-xs">
                Rp {(item.product_price * item.quantity).toLocaleString("id-ID")}
              </span>
            </div>
          ))}
        </div>

        <div className="bg-white/5 rounded-2xl p-6 flex justify-between items-center border border-white/10">
          <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">
            Total Paid
          </span>
          <span className="text-2xl font-bold text-green-400 font-mono">
            Rp {order.total.toLocaleString("id-ID")}
          </span>
        </div>

        <div className="mt-10 space-y-3">
          <Link
            href="/"
            className="block w-full text-center bg-green-500 text-black font-bold py-4 rounded-xl text-xs uppercase tracking-widest hover:bg-green-400 transition-colors"
          >
            Continue Shopping
          </Link>
          <p className="text-center text-xs text-gray-400">
            A copy of the receipt has been saved to your account
          </p>
        </div>
      </div>

      <p className="mt-8 text-xs text-gray-400 uppercase tracking-widest">
        &copy; 2026 | WARKOP REBAHAN
      </p>
    </div>
  );
}
