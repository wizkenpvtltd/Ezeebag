import Link from "next/link";
import { isAuthed } from "@/app/actions";
import { prisma } from "@/lib/prisma";
import LoginForm from "../login-form";
import ProductForm from "./product-form";
import ProductRow from "./product-row";
import { heading, navButton, cardBg } from "@/lib/ui";

export default async function ProductsPage() {
  const authed = await isAuthed();

  if (!authed) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-950 px-6 py-12">
        <h1 className={heading}>Owner Login</h1>
        <LoginForm redirectTo="/dashboard/products" />
      </div>
    );
  }

  const products = await prisma.product.findMany({ orderBy: { createdAt: "asc" } });

  return (
    <div className="flex flex-1 flex-col gap-6 bg-zinc-950 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={heading}>Product Catalogue</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/owner" className={navButton}>
            ← Hub
          </Link>
          <Link href="/dashboard" className={navButton}>
            Orders
          </Link>
          <Link href="/dashboard/transactions" className={navButton}>
            Transactions
          </Link>
          <Link href="/dashboard/customers" className={navButton}>
            Customers
          </Link>
        </div>
      </div>

      <ProductForm />

      {products.length === 0 ? (
        <p className="text-zinc-400">No products yet. Add your first one above.</p>
      ) : (
        <div className={`overflow-x-auto ${cardBg} p-4`}>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-zinc-800 text-xs uppercase tracking-wide text-zinc-500">
                <th className="pb-2 pr-4 font-medium">Photo</th>
                <th className="pb-2 pr-4 font-medium">Name</th>
                <th className="pb-2 pr-4 font-medium">Price</th>
                <th className="pb-2 pr-4 font-medium">Unit</th>
                <th className="pb-2 pr-4 font-medium">Status</th>
                <th className="pb-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <ProductRow key={p.id} product={p} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
