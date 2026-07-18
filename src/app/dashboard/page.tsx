import Link from "next/link";
import { isAuthed, logout } from "@/app/actions";
import { prisma } from "@/lib/prisma";
import LoginForm from "./login-form";
import OrderRow from "./order-row";
import { heading, navButton, secondaryButton, pillNeutral, cardBg } from "@/lib/ui";

export default async function DashboardPage() {
  const authed = await isAuthed();

  if (!authed) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-950 px-6 py-12">
        <h1 className={heading}>Owner Login</h1>
        <LoginForm redirectTo="/dashboard" />
      </div>
    );
  }

  const orders = await prisma.order.findMany({
    where: { settled: false },
    orderBy: [{ deliveryDate: "asc" }, { createdAt: "asc" }],
    include: { items: true },
  });

  const totalsByProduct = new Map<string, { qty: number; unit: string }>();
  for (const order of orders) {
    for (const item of order.items) {
      const existing = totalsByProduct.get(item.productName);
      if (existing) {
        existing.qty += item.qty;
      } else {
        totalsByProduct.set(item.productName, { qty: item.qty, unit: item.unit });
      }
    }
  }
  const unpaidCount = orders.filter((o) => !o.paid).length;

  return (
    <div className="flex flex-1 flex-col gap-6 bg-zinc-950 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className={heading}>Orders Dashboard</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/owner" className={navButton}>
            ← Hub
          </Link>
          <Link href="/dashboard/products" className={navButton}>
            Catalog
          </Link>
          <Link href="/dashboard/transactions" className={navButton}>
            Transactions
          </Link>
          <Link href="/dashboard/customers" className={navButton}>
            Customers
          </Link>
          <form action={logout}>
            <button type="submit" className={secondaryButton}>
              Log out
            </button>
          </form>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[...totalsByProduct.entries()].map(([name, { qty, unit }]) => (
          <span key={name} className={pillNeutral}>
            {name}: {qty} {unit}
          </span>
        ))}
        <span className={pillNeutral}>Unpaid orders: {unpaidCount}</span>
      </div>

      {orders.length === 0 ? (
        <p className="text-zinc-400">No orders yet.</p>
      ) : (
        <div className={`overflow-x-auto ${cardBg} p-4`}>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-zinc-800 text-xs uppercase tracking-wide text-zinc-500">
                <th className="pb-2 pr-4 font-medium">Customer</th>
                <th className="pb-2 pr-4 font-medium">Delivery</th>
                <th className="pb-2 pr-4 font-medium">Items</th>
                <th className="pb-2 pr-4 font-medium">Payment</th>
                <th className="pb-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
