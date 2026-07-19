"use client";

import { useRef, useState, useTransition } from "react";
import { updateProduct, toggleProductActive, deleteProduct } from "@/app/products-actions";
import { secondaryButton, dangerButton } from "@/lib/ui";
import Spinner from "@/components/spinner";

type Product = {
  id: string;
  name: string;
  imageUrl: string | null;
  price: number;
  unit: string;
  active: boolean;
};

const smallInput =
  "rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none";

export default function ProductRow({ product }: { product: Product }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(product.name);
  const [price, setPrice] = useState(String(product.price));
  const [unit, setUnit] = useState(product.unit);
  const [imageUrl, setImageUrl] = useState(product.imageUrl);
  const [active, setActive] = useState(product.active);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();

  function handleActiveToggle() {
    const next = !active;
    setActive(next);
    startTransition(() => {
      toggleProductActive(product.id, next);
    });
  }

  function handleSave() {
    setError(null);
    const priceNum = Number(price);
    if (!name.trim() || !Number.isFinite(priceNum) || priceNum < 0) {
      setError("Enter a valid name and price.");
      return;
    }
    const fd = new FormData();
    fd.set("name", name.trim());
    fd.set("price", price);
    fd.set("unit", unit.trim() || "unit");
    if (fileRef.current?.files?.[0]) {
      fd.set("image", fileRef.current.files[0]);
      const reader = new FileReader();
      reader.onload = () => setImageUrl(reader.result as string);
      reader.readAsDataURL(fileRef.current.files[0]);
    }
    startTransition(() => {
      updateProduct(product.id, fd);
    });
    setEditing(false);
  }

  function handleDelete() {
    if (!confirm(`Delete "${product.name}"? Past orders will keep their record of it.`)) return;
    startTransition(() => {
      deleteProduct(product.id);
    });
  }

  return (
    <tr className="border-b border-zinc-800 align-top">
      <td className="py-3 pr-4">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt={name} className="h-12 w-12 rounded object-cover" />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded bg-zinc-800 text-xs text-zinc-500">
            No photo
          </div>
        )}
      </td>
      <td className="py-3 pr-4">
        {editing ? (
          <input value={name} onChange={(e) => setName(e.target.value)} className={`w-32 ${smallInput}`} />
        ) : (
          <span className="font-medium text-zinc-100">{name}</span>
        )}
      </td>
      <td className="py-3 pr-4">
        {editing ? (
          <input
            type="number"
            min={0}
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className={`w-20 ${smallInput}`}
          />
        ) : (
          <span className="text-zinc-200">₹{price}</span>
        )}
      </td>
      <td className="py-3 pr-4">
        {editing ? (
          <input value={unit} onChange={(e) => setUnit(e.target.value)} className={`w-24 ${smallInput}`} />
        ) : (
          <span className="text-zinc-400">{unit}</span>
        )}
      </td>
      <td className="py-3 pr-4">
        {editing && <input ref={fileRef} type="file" accept="image/*" className="mb-2 text-xs text-zinc-300" />}
        <label className="flex items-center gap-2 text-sm text-zinc-300">
          <input type="checkbox" checked={active} onChange={handleActiveToggle} disabled={isPending} />
          {active ? "Active" : "Hidden"}
        </label>
      </td>
      <td className="py-3">
        <div className="flex flex-col items-start gap-1">
          {editing ? (
            <>
              <button onClick={handleSave} disabled={isPending} className={secondaryButton}>
                {isPending ? <Spinner /> : "Save"}
              </button>
              <button
                onClick={() => {
                  setEditing(false);
                  setName(product.name);
                  setPrice(String(product.price));
                  setUnit(product.unit);
                }}
                className={secondaryButton}
              >
                Cancel
              </button>
            </>
          ) : (
            <button onClick={() => setEditing(true)} className={secondaryButton}>
              Edit
            </button>
          )}
          <button onClick={handleDelete} disabled={isPending} className={dangerButton}>
            {isPending ? <Spinner /> : "Delete"}
          </button>
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>
      </td>
    </tr>
  );
}
