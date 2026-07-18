"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

const AUTH_COOKIE = "shop_session";

export type CreateOrderState = {
  ok: boolean;
  error?: string;
};

export type CustomerLookup = {
  name: string;
  balance: number;
  houseNumber: string | null;
};

export async function getCustomerInfo(phone: string): Promise<CustomerLookup | null> {
  const trimmed = phone.trim();
  if (!trimmed) return null;

  const customer = await prisma.customer.findUnique({ where: { phone: trimmed } });
  if (!customer) return null;
  return { name: customer.name, balance: customer.balance, houseNumber: customer.houseNumber };
}

export async function createOrder(
  _prevState: CreateOrderState,
  formData: FormData
): Promise<CreateOrderState> {
  const customerName = String(formData.get("customerName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const houseNumber = String(formData.get("houseNumber") ?? "").trim();
  const deliveryDate = String(formData.get("deliveryDate") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (!customerName || !phone || !houseNumber || !deliveryDate) {
    return {
      ok: false,
      error: "Please fill in your name, phone, apartment number, and delivery date.",
    };
  }

  let rawItems: unknown;
  try {
    rawItems = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { ok: false, error: "Something went wrong with your item selection." };
  }
  if (!Array.isArray(rawItems)) {
    return { ok: false, error: "Something went wrong with your item selection." };
  }

  const lines = rawItems
    .filter(
      (l): l is { productId: string; qty: number } =>
        !!l && typeof l.productId === "string" && Number(l.qty) > 0
    )
    .map((l) => ({ productId: l.productId, qty: Math.floor(Number(l.qty)) }));

  if (lines.length === 0) {
    return { ok: false, error: "Please select at least one product and quantity." };
  }

  const products = await prisma.product.findMany({
    where: { id: { in: lines.map((l) => l.productId) }, active: true },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  const items = lines
    .map((l) => {
      const product = productMap.get(l.productId);
      if (!product) return null;
      return {
        productId: product.id,
        productName: product.name,
        unit: product.unit,
        unitPrice: product.price,
        qty: l.qty,
      };
    })
    .filter((i): i is NonNullable<typeof i> => i !== null);

  if (items.length === 0) {
    return { ok: false, error: "The selected products are no longer available." };
  }

  const existingCustomer = await prisma.customer.findUnique({ where: { phone } });

  await prisma.$transaction([
    prisma.order.create({
      data: {
        customerName,
        phone,
        deliveryDate,
        notes: notes || null,
        items: { create: items },
      },
    }),
    existingCustomer
      ? prisma.customer.update({
          where: { phone },
          data: existingCustomer.houseNumber ? {} : { houseNumber },
        })
      : prisma.customer.create({
          data: { phone, name: customerName, houseNumber, balance: 0 },
        }),
  ]);

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/customers");
  return { ok: true };
}

export async function login(
  _prevState: { error?: string },
  formData: FormData
): Promise<{ error?: string }> {
  const password = String(formData.get("password") ?? "");
  const expected = process.env.DASHBOARD_PASSWORD ?? "";
  const requestedRedirect = String(formData.get("redirectTo") ?? "");
  const redirectTo =
    requestedRedirect.startsWith("/") && !requestedRedirect.startsWith("//")
      ? requestedRedirect
      : "/owner";

  if (!expected || password !== expected) {
    return { error: "Incorrect password." };
  }

  const store = await cookies();
  store.set(AUTH_COOKIE, expected, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  redirect(redirectTo);
}

export async function logout() {
  const store = await cookies();
  store.delete(AUTH_COOKIE);
  redirect("/owner");
}

export async function isAuthed(): Promise<boolean> {
  const expected = process.env.DASHBOARD_PASSWORD ?? "";
  if (!expected) return false;
  const store = await cookies();
  return store.get(AUTH_COOKIE)?.value === expected;
}

export async function setPaid(id: string, paid: boolean, paymentMethod: string, amount: string) {
  if (!(await isAuthed())) throw new Error("Unauthorized");

  await prisma.order.update({
    where: { id },
    data: {
      paid,
      paymentMethod: paid ? paymentMethod || null : null,
      amount: paid && amount ? Number(amount) : null,
    },
  });

  revalidatePath("/dashboard");
}

export async function deleteOrder(id: string) {
  if (!(await isAuthed())) throw new Error("Unauthorized");

  await prisma.order.delete({ where: { id } });
  revalidatePath("/dashboard");
}

export async function settleOrder(id: string, amountPaid: string, datePaid: string) {
  if (!(await isAuthed())) throw new Error("Unauthorized");

  const amount = Number(amountPaid);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Enter a valid amount paid.");
  }
  if (!datePaid) {
    throw new Error("Enter a valid date paid.");
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!order) throw new Error("Order not found.");

  const orderTotal = order.items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
  const adjustment = amount - orderTotal;

  await prisma.$transaction([
    prisma.order.update({
      where: { id },
      data: {
        settled: true,
        amountPaid: amount,
        datePaid,
        paid: true,
        amount,
      },
    }),
    prisma.customer.upsert({
      where: { phone: order.phone },
      update: { balance: { increment: adjustment } },
      create: { phone: order.phone, name: order.customerName, balance: adjustment },
    }),
  ]);

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/customers");
}

export async function updateTransaction(id: string, amountPaid: string, datePaid: string) {
  if (!(await isAuthed())) throw new Error("Unauthorized");

  const amount = Number(amountPaid);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Enter a valid amount paid.");
  }
  if (!datePaid) {
    throw new Error("Enter a valid date paid.");
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!order || !order.settled) throw new Error("Settled order not found.");

  const orderTotal = order.items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
  const oldAdjustment = (order.amountPaid ?? 0) - orderTotal;
  const newAdjustment = amount - orderTotal;
  const delta = newAdjustment - oldAdjustment;

  await prisma.$transaction([
    prisma.order.update({
      where: { id },
      data: { amountPaid: amount, datePaid, amount },
    }),
    prisma.customer.upsert({
      where: { phone: order.phone },
      update: { balance: { increment: delta } },
      create: { phone: order.phone, name: order.customerName, balance: newAdjustment },
    }),
  ]);

  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/customers");
}

export async function deleteTransaction(id: string) {
  if (!(await isAuthed())) throw new Error("Unauthorized");

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!order || !order.settled) throw new Error("Settled order not found.");

  const orderTotal = order.items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
  const oldAdjustment = (order.amountPaid ?? 0) - orderTotal;

  const customer = await prisma.customer.findUnique({ where: { phone: order.phone } });

  await prisma.$transaction([
    ...(customer
      ? [
          prisma.customer.update({
            where: { phone: order.phone },
            data: { balance: { decrement: oldAdjustment } },
          }),
        ]
      : []),
    prisma.order.delete({ where: { id } }),
  ]);

  revalidatePath("/dashboard/transactions");
  revalidatePath("/dashboard/customers");
}
