import OrderForm from "@/app/order-form";
import { prisma } from "@/lib/prisma";

export default async function Home() {
  const products = await prisma.product.findMany({
    where: { active: true },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="flex flex-col flex-1 items-center bg-zinc-950 font-sans">
      <main className="flex w-full max-w-md flex-col gap-6 px-6 py-12">
        <div className="flex flex-col gap-1 text-center">
          <h1 className="text-2xl font-semibold text-zinc-50">Daily Order</h1>
          <p className="text-sm text-zinc-400">
            Place your order below. Payment is collected in person at delivery.
          </p>
        </div>
        <OrderForm products={products} />
      </main>
    </div>
  );
}
