import Link from "next/link";
import { isAuthed, logout } from "@/app/actions";
import { prisma } from "@/lib/prisma";
import LoginForm from "./login-form";
import OrderRow from "./order-row";
import DateFilter from "./date-filter";
import ExportCsvButton from "@/components/export-csv-button";
import { toCsv } from "@/lib/csv";
import { heading, navButton, secondaryButton, pillNeutral, cardBg } from "@/lib/ui";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const authed = await isAuthed();

  if (!authed) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-950 px-6 py-12">
        <h1 className={heading}>Owner Login</h1>
        <LoginForm redirectTo="/dashboard" />
      </div>
    );
  }

  const params = await searchParams;
  const dateFilter = typeof params.date === "string" ? params.date : "";

  const [orders, products] = await Promise.all([
    prisma.order.findMany({
      where: { settled: false, ...(dateFilter ? { deliveryDate: dateFilter } : {}) },
      orderBy: [{ deliveryDate: "asc" }, { createdAt: "asc" }],
      include: { items: true },
    }),
    prisma.product.findMany({ where: { active: true }, orderBy: { createdAt: "asc" } }),
  ]);

  const pendingOrders = orders.filter((o) => !o.delivered);
  const awaitingPayment = orders.filter((o) => o.delivered && !o.settled);

  const totalsByProduct = new Map<string, { qty: number; unit: string }>();
  for (const order of orders) {
    for (const item of order.items) {
      const existing = totalsByProduct.get(item.productName);
      if (existing) existing.qty += item.qty;
      else totalsByProduct.set(item.productName, { qty: item.qty, unit: item.unit });
    }
  }

  const groups = new Map<string, typeof pendingOrders>();
  for (const order of pendingOrders) {
    const key = order.houseNumber || "Unassigned";
    const list = groups.get(key);
    if (list) list.push(order);
    else groups.set(key, [order]);
  }
  const sortedGroupKeys = [...groups.keys()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const csv = toCsv(orders, [
    { header: "Customer", value: (o) => o.customerName },
    { header: "Phone", value: (o) => o.phone },
    { header: "House Number", value: (o) => o.houseNumber ?? "" },
    { header: "Delivery Date", value: (o) => o.deliveryDate },
    { header: "Status", value: (o) => (o.settled ? "Settled" : o.delivered ? "Delivered" : "Pending") },
    { header: "Total", value: (o) => o.items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0) },
    {
      header: "Items",
      value: (o) => o.items.map((i) => `${i.productName} x${i.qty}`).join("; "),
    },
  ]);

  return (
    <div className="flex flex-1 flex-col gap-6 bg-zinc-950 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={heading}>Orders Dashboard</h1>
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

      <DateFilter activeDate={dateFilter} />

      <div className="flex flex-wrap items-center gap-2">
        {[...totalsByProduct.entries()].map(([name, { qty, unit }]) => (
          <span key={name} className={pillNeutral}>
            {name}: {qty} {unit}
          </span>
        ))}
        <span className={pillNeutral}>Pending: {pendingOrders.length}</span>
        <span className={pillNeutral}>Awaiting payment: {awaitingPayment.length}</span>
        <ExportCsvButton filename="orders.csv" csv={csv} />
      </div>

      {orders.length === 0 ? (
        <p className="text-zinc-400">No orders{dateFilter ? " for this date" : ""}.</p>
      ) : (
        <>
          {sortedGroupKeys.map((key) => (
            <div key={key} className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                House {key} ({groups.get(key)!.length})
              </h2>
              <div className={`overflow-x-auto ${cardBg} p-4`}>
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-zinc-800 text-xs uppercase tracking-wide text-zinc-500">
                      <th className="pb-2 pr-4 font-medium">Customer</th>
                      <th className="pb-2 pr-4 font-medium">Delivery</th>
                      <th className="pb-2 pr-4 font-medium">Items</th>
                      <th className="pb-2 pr-4 font-medium">Status</th>
                      <th className="pb-2 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.get(key)!.map((order) => (
                      <OrderRow key={order.id} order={order} products={products} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          {awaitingPayment.length > 0 && (
            <div className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                Delivered — Awaiting Payment ({awaitingPayment.length})
              </h2>
              <div className={`overflow-x-auto ${cardBg} p-4`}>
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-zinc-800 text-xs uppercase tracking-wide text-zinc-500">
                      <th className="pb-2 pr-4 font-medium">Customer</th>
                      <th className="pb-2 pr-4 font-medium">Delivery</th>
                      <th className="pb-2 pr-4 font-medium">Items</th>
                      <th className="pb-2 pr-4 font-medium">Status</th>
                      <th className="pb-2 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {awaitingPayment.map((order) => (
                      <OrderRow key={order.id} order={order} products={products} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
