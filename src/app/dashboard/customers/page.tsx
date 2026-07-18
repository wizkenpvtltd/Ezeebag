import Link from "next/link";
import { isAuthed } from "@/app/actions";
import { prisma } from "@/lib/prisma";
import LoginForm from "../login-form";
import CustomerForm from "./customer-form";
import CustomerRow from "./customer-row";
import { heading, navButton, pillNeutral, pillDanger, pillSuccess, cardBg } from "@/lib/ui";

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

  const customers = await prisma.customer.findMany({ orderBy: { phone: "asc" } });
  const totalDue = customers.filter((c) => c.balance < 0).reduce((sum, c) => sum + Math.abs(c.balance), 0);
  const totalAdvance = customers.filter((c) => c.balance > 0).reduce((sum, c) => sum + c.balance, 0);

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

      <div className="flex flex-wrap gap-2">
        <span className={pillNeutral}>
          {customers.length} customer{customers.length === 1 ? "" : "s"}
        </span>
        <span className={pillDanger}>Total due: ₹{totalDue}</span>
        <span className={pillSuccess}>Total advance: ₹{totalAdvance}</span>
      </div>

      <p className="text-sm text-zinc-400">
        Balances update automatically when an order is settled with an amount different from its
        total. Positive balance means the customer has an advance with the store; negative means
        they owe a due.
      </p>

      <CustomerForm />

      {customers.length === 0 ? (
        <p className="text-zinc-400">No customers yet. Add one above.</p>
      ) : (
        <div className={`overflow-x-auto ${cardBg} p-4`}>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-zinc-800 text-xs uppercase tracking-wide text-zinc-500">
                <th className="pb-2 pr-4 font-medium">Phone</th>
                <th className="pb-2 pr-4 font-medium">Name</th>
                <th className="pb-2 pr-4 font-medium">House number</th>
                <th className="pb-2 pr-4 font-medium">Due / Advance</th>
                <th className="pb-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <CustomerRow key={c.phone} customer={c} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
