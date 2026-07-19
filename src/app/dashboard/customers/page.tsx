import Link from "next/link";
import { isAuthed } from "@/app/actions";
import { prisma } from "@/lib/prisma";
import LoginForm from "../login-form";
import CustomerForm from "./customer-form";
import CustomersTable from "./customers-table";
import ExportCsvButton from "@/components/export-csv-button";
import { toCsv } from "@/lib/csv";
import { heading, navButton, pillNeutral, pillDanger, pillSuccess } from "@/lib/ui";

export default async function CustomersPage() {
  const authed = await isAuthed();

  if (!authed) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-950 px-6 py-12">
        <h1 className={heading}>Owner Login</h1>
        <LoginForm redirectTo="/dashboard/customers" />
      </div>
    );
  }

  const [customers, activeOrders, deliveredOrders, settledOrders] = await Promise.all([
    prisma.customer.findMany({ orderBy: { phone: "asc" } }),
    prisma.order.findMany({ where: { settled: false }, include: { items: true } }),
    prisma.order.findMany({ where: { delivered: true }, include: { items: true } }),
    prisma.order.findMany({ where: { settled: true } }),
  ]);

  const activeByPhone = new Map<string, number>();
  for (const order of activeOrders) {
    const total = order.items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
    activeByPhone.set(order.phone, (activeByPhone.get(order.phone) ?? 0) + total);
  }

  const customersWithActive = customers.map((c) => ({
    ...c,
    activeOrderAmount: activeByPhone.get(c.phone) ?? 0,
  }));

  const totalDue = customers.filter((c) => c.balance < 0).reduce((sum, c) => sum + Math.abs(c.balance), 0);
  const totalAdvance = customers.filter((c) => c.balance > 0).reduce((sum, c) => sum + c.balance, 0);

  const totalInvoiced = deliveredOrders.reduce(
    (sum, o) => sum + o.items.reduce((s, i) => s + i.qty * i.unitPrice, 0),
    0
  );
  const totalReceived = settledOrders.reduce((sum, o) => sum + (o.amountPaid ?? 0), 0);

  const csv = toCsv(customersWithActive, [
    { header: "Phone", value: (c) => c.phone },
    { header: "Name", value: (c) => c.name },
    { header: "House Number", value: (c) => c.houseNumber ?? "" },
    { header: "Balance", value: (c) => c.balance },
    { header: "Active Order Amount", value: (c) => c.activeOrderAmount },
  ]);

  return (
    <div className="flex flex-1 flex-col gap-6 bg-zinc-950 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={heading}>Customers</h1>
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
          <Link href="/dashboard/transactions" className={navButton}>
            Transactions
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className={pillNeutral}>
          {customers.length} customer{customers.length === 1 ? "" : "s"}
        </span>
        <span className={pillDanger}>Total due: ₹{totalDue}</span>
        <span className={pillSuccess}>Total advance: ₹{totalAdvance}</span>
        <span className={pillNeutral}>Total invoiced: ₹{totalInvoiced}</span>
        <span className={pillNeutral}>Payment received: ₹{totalReceived}</span>
        <ExportCsvButton filename="customers.csv" csv={csv} />
      </div>

      <p className="text-sm text-zinc-400">
        Balances update automatically when an order is delivered or paid. Positive balance means
        the customer has an advance with the store; negative means they owe a due. Active orders
        are those not yet settled.
      </p>

      <CustomerForm />

      {customers.length === 0 ? (
        <p className="text-zinc-400">No customers yet. Add one above.</p>
      ) : (
        <CustomersTable customers={customersWithActive} />
      )}
    </div>
  );
}
