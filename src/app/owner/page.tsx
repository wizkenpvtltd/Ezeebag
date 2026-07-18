import Link from "next/link";
import { isAuthed, logout } from "@/app/actions";
import LoginForm from "@/app/dashboard/login-form";
import { heading, secondaryButton } from "@/lib/ui";

const LINKS = [
  { href: "/dashboard", label: "Order Dashboard", description: "View and manage incoming orders" },
  { href: "/dashboard/products", label: "Catalog", description: "Manage products, prices, and photos" },
  { href: "/dashboard/transactions", label: "Transactions", description: "Settled orders and payment history" },
  { href: "/dashboard/customers", label: "Customers", description: "Phone, house number, and due/advance balances" },
];

export default async function OwnerHubPage() {
  const authed = await isAuthed();

  if (!authed) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-950 px-6 py-12">
        <h1 className={heading}>Owner Login</h1>
        <LoginForm redirectTo="/owner" />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center gap-8 bg-zinc-950 px-6 py-12">
      <div className="flex w-full max-w-md items-center justify-between">
        <h1 className={heading}>Store Owner</h1>
        <form action={logout}>
          <button type="submit" className={secondaryButton}>
            Log out
          </button>
        </form>
      </div>

      <div className="grid w-full max-w-md grid-cols-1 gap-4 sm:grid-cols-2">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex flex-col gap-1 rounded-xl border border-zinc-800 bg-zinc-900 p-4 transition-colors hover:border-indigo-600 hover:bg-zinc-800"
          >
            <span className="text-base font-medium text-zinc-100">{link.label}</span>
            <span className="text-sm text-zinc-400">{link.description}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
