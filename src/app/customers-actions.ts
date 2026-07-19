"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { isAuthed } from "@/app/actions";
import { normalizePhone, isValidPhone } from "@/lib/phone";

export type CustomerFormState = {
  ok: boolean;
  error?: string;
};

export async function createCustomer(
  _prevState: CustomerFormState,
  formData: FormData
): Promise<CustomerFormState> {
  if (!(await isAuthed())) return { ok: false, error: "Unauthorized" };

  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const name = String(formData.get("name") ?? "").trim();
  const houseNumber = String(formData.get("houseNumber") ?? "").trim();
  const balance = Number(formData.get("balance") ?? 0);

  if (!isValidPhone(phone) || !name) {
    return { ok: false, error: "A valid 10-digit phone number and name are required." };
  }
  if (!Number.isFinite(balance)) {
    return { ok: false, error: "Enter a valid balance." };
  }

  const existing = await prisma.customer.findUnique({ where: { phone } });
  if (existing) {
    return { ok: false, error: "A customer with this phone number already exists." };
  }

  await prisma.customer.create({
    data: { phone, name, houseNumber: houseNumber || null, balance },
  });

  revalidatePath("/dashboard/customers");
  return { ok: true };
}

export async function updateCustomer(phone: string, formData: FormData) {
  if (!(await isAuthed())) throw new Error("Unauthorized");

  const name = String(formData.get("name") ?? "").trim();
  const houseNumber = String(formData.get("houseNumber") ?? "").trim();
  const balance = Number(formData.get("balance") ?? NaN);

  if (!name || !Number.isFinite(balance)) {
    throw new Error("Invalid customer data.");
  }

  await prisma.customer.update({
    where: { phone },
    data: { name, houseNumber: houseNumber || null, balance },
  });

  revalidatePath("/dashboard/customers");
}

export async function deleteCustomer(phone: string) {
  if (!(await isAuthed())) throw new Error("Unauthorized");

  await prisma.customer.delete({ where: { phone } });
  revalidatePath("/dashboard/customers");
}
