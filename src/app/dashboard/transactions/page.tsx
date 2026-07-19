import Link from "next/link";
import { isAuthed } from "@/app/actions";
import { prisma } from "@/lib/prisma";
import { resolveRange, type RangeKey } from "@/lib/date-range";
import LoginForm from "../login-form";
import RangePicker from "./range-picker";
import TransactionRow from "./transaction-row";
import ExportCsvButton from "@/components/export-csv-button";
import { toCsv } from "@/lib/csv";
import { heading, navButton, pillNeutral, cardBg } from "@/lib/ui";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const authed = await isAuthed();

  if (!authed) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-950 px-6 py-12">
        <h1 className={heading}>Owner Login</h1>
        <LoginForm redirectTo="/dashboard/transactions" />
      </div>
    );
  }

  const params = await searchParams;
  const rangeParam = typeof params.range === "string" ? params.range : "today";
  const customStart = typeof params.start === "string" ? params.start : "";
  const customEnd = typeof params.end === "string" ? params.end : "";
  const phoneFilter = typeof params.phone === "string" ? params.phone : "";
  const { start, end, key } = resolveRange(rangeParam, customStart, customEnd);

  const orders = await prisma.order.findMany({
    where: {
      settled: true,
      ...(start && end ? { datePaid: { gte: start, lte: end } } : {}),
      ...(phoneFilter ? { phone: phoneFilter } : {}),
    },
    orderBy: [{ datePaid: "desc" }],
    include: { items: true },
  });

  const totalRevenue = orders.reduce((sum, o) => sum + (o.amountPaid ?? 0), 0);

  const csv = toCsv(orders, [
    { header: "Customer", value: (o) => o.customerName },
    { header: "Phone", value: (o) => o.phone },
    { header: "House Number", value: (o) => o.houseNumber ?? "" },
    { header: "Delivery Date", value: (o) => o.deliveryDate },
    { header: "Date Paid", value: (o) => o.datePaid ?? "" },
    { header: "Invoiced", value: (o) => o.amount ?? 0 },
    { header: "Paid", value: (o) => o.amountPaid ?? 0 },
    { header: "Items", value: (o) => o.items.map((i) => `${i.productName} x${i.qty}`).join("; ") },
  ]);

  return (
    <div className="flex flex-1 flex-col gap-6 bg-zinc-950 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={heading}>Transactions</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/owner" className={navButton}>
            ← Hub
          </Link>
          <Link href="/dashboard" className={navButton}>
            Orders
          </Link>
          <Link href="/dashboard/products" className={navButton}>
            Catalog
          </Link>
          <Link href="/dashboard/customers" className={navButton}>
            Customers
          </Link>
        </div>
      </div>

      <RangePicker activeRange={key as RangeKey} customStart={customStart} customEnd={customEnd} />

      <div className="flex flex-wrap items-center gap-2">
        <span className={pillNeutral}>
          {orders.length} settled order{orders.length === 1 ? "" : "s"}
        </span>
        <span className={pillNeutral}>Total collected: ₹{totalRevenue}</span>
        {phoneFilter && (
          <>
            <span className={pillNeutral}>Filtered to {phoneFilter}</span>
            <Link href={`/dashboard/transactions?range=${rangeParam}`} className={navButton}>
              Clear filter
            </Link>
          </>
        )}
        <ExportCsvButton filename="transactions.csv" csv={csv} />
      </div>

      {orders.length === 0 ? (
        <p className="text-zinc-400">No settled orders in this range.</p>
      ) : (
        <div className={`overflow-x-auto ${cardBg} p-4`}>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-zinc-800 text-xs uppercase tracking-wide text-zinc-500">
                <th className="pb-2 pr-4 font-medium">Customer</th>
                <th className="pb-2 pr-4 font-medium">Delivery</th>
                <th className="pb-2 pr-4 font-medium">Items</th>
                <th className="pb-2 pr-4 font-medium">Date paid</th>
                <th className="pb-2 pr-4 font-medium">Invoiced</th>
                <th className="pb-2 pr-4 font-medium">Paid</th>
                <th className="pb-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <TransactionRow key={order.id} order={order} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
