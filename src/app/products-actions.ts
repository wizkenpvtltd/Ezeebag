"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { isAuthed } from "@/app/actions";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export type ProductFormState = {
  ok: boolean;
  error?: string;
};

async function imageFileToDataUrl(file: File | null): Promise<string | null | undefined> {
  if (!file || file.size === 0) return undefined;
  if (!file.type.startsWith("image/")) {
    throw new Error("Image must be a picture file (png, jpg, webp, etc).");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image must be smaller than 2MB.");
  }
  const buf = Buffer.from(await file.arrayBuffer());
  return `data:${file.type};base64,${buf.toString("base64")}`;
}

export async function createProduct(
  _prevState: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  if (!(await isAuthed())) return { ok: false, error: "Unauthorized" };

  const name = String(formData.get("name") ?? "").trim();
  const price = Number(formData.get("price") ?? NaN);
  const unit = String(formData.get("unit") ?? "").trim() || "unit";
  const imageFile = formData.get("image") as File | null;

  if (!name) return { ok: false, error: "Product name is required." };
  if (!Number.isFinite(price) || price < 0) {
    return { ok: false, error: "Enter a valid price." };
  }

  let imageUrl: string | null | undefined;
  try {
    imageUrl = await imageFileToDataUrl(imageFile);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Invalid image." };
  }

  await prisma.product.create({
    data: { name, price, unit, imageUrl: imageUrl ?? null },
  });

  revalidatePath("/dashboard/products");
  revalidatePath("/");
  return { ok: true };
}

export async function updateProduct(id: string, formData: FormData) {
  if (!(await isAuthed())) throw new Error("Unauthorized");

  const name = String(formData.get("name") ?? "").trim();
  const price = Number(formData.get("price") ?? NaN);
  const unit = String(formData.get("unit") ?? "").trim() || "unit";
  const imageFile = formData.get("image") as File | null;

  if (!name || !Number.isFinite(price) || price < 0) {
    throw new Error("Invalid product data.");
  }

  const imageUrl = await imageFileToDataUrl(imageFile);

  await prisma.product.update({
    where: { id },
    data: {
      name,
      price,
      unit,
      ...(imageUrl !== undefined ? { imageUrl } : {}),
    },
  });

  revalidatePath("/dashboard/products");
  revalidatePath("/");
}

export async function toggleProductActive(id: string, active: boolean) {
  if (!(await isAuthed())) throw new Error("Unauthorized");

  await prisma.product.update({ where: { id }, data: { active } });

  revalidatePath("/dashboard/products");
  revalidatePath("/");
}

export async function deleteProduct(id: string) {
  if (!(await isAuthed())) throw new Error("Unauthorized");

  await prisma.product.delete({ where: { id } });

  revalidatePath("/dashboard/products");
  revalidatePath("/");
}
