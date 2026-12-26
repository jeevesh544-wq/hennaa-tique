"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag, Zap, Truck, RotateCcw, ShieldCheck } from "lucide-react";
import clsx from "clsx";
import { Price } from "@/components/ui";
import { QtyStepper } from "@/components/layout/CartDrawer";
import { useCart } from "@/store/cart";
import { useSession } from "@/store/session";

type Variant = { id: string; name: string; size: string | null; measured?: boolean; color: string | null; colorHex: string | null; price: number; mrp: number; stock: number };

export function ProductPurchase({
  product,
}: {
  product: { id: string; slug: string; name: string; image: string | null; price: number; mrp: number; stock: number; variants: Variant[] };
}) {
  const hasVariants = product.variants.length > 0;
  const firstInStock = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [variantId, setVariantId] = useState<string | null>(firstInStock?.id ?? null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const add = useCart((s) => s.add);
  const openDrawer = useCart((s) => s.openDrawer);
  const wished = useSession((s) => s.wishlist.includes(product.id));
  const toggle = useSession((s) => s.toggleWishlist);
  const router = useRouter();

  const variant = useMemo(() => product.variants.find((v) => v.id === variantId) ?? null, [product.variants, variantId]);
  const price = variant ? variant.price : product.price;
  const mrp = variant ? variant.mrp : product.mrp;
  const stock = variant ? variant.stock : product.stock;

  // Group variants by size and colour where the product uses them.
  const sizes = [...new Set(product.variants.map((v) => v.size).filter(Boolean))] as string[];
  const colors = [...new Map(product.variants.filter((v) => v.color).map((v) => [v.color, v])).values()];
  const simple = sizes.length === 0 && colors.length === 0;

  const pick = (size?: string | null, color?: string | null) => {
    const nextSize = size ?? variant?.size ?? null;
    const nextColor = color ?? variant?.color ?? null;
    const match =
      product.variants.find((v) => v.size === nextSize && v.color === nextColor) ??
      product.variants.find((v) => (size ? v.size === size : v.color === color));
    if (match) {
      setVariantId(match.id);
      setQty(1);
    }
  };

  const doAdd = () => {
    setError(null);
    if (hasVariants && !variant) return setError("Please choose an option.");
    if (stock <= 0) return setError("This option is out of stock.");
    add({
      productId: product.id,
      variantId: variant?.id ?? null,
      quantity: qty,
      name: product.name,
      slug: product.slug,
      image: product.image,
      variantName: variant?.name ?? null,
      price,
      mrp,
      maxQty: stock,
    });
    return true;
  };

  return (
    <div className="space-y-6">
      <div>
        <Price price={price} mrp={mrp} size="lg" />
        <p className="mt-1 text-xs text-charcoal-400">Inclusive of all taxes</p>
      </div>

      {hasVariants && (
        <div className="space-y-4">
          {sizes.length > 0 && (
            <div>
              <p className="label">{product.variants.some((x) => x.measured) ? "Pack size" : "Size"} {variant?.size && <span className="normal-case tracking-normal text-charcoal-400">— {variant.size}</span>}</p>
              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const out = product.variants.filter((v) => v.size === s).every((v) => v.stock <= 0);
                  return (
                    <button
                      key={s}
                      onClick={() => pick(s, null)}
                      className={clsx(
                        "min-w-12 rounded-full border px-4 py-2 text-sm transition",
                        variant?.size === s ? "border-plum bg-plum text-ivory" : "border-plum/20 bg-white hover:border-rose",
                        out && "line-through opacity-50",
                      )}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {colors.length > 0 && (
            <div>
              <p className="label">Colour {variant?.color && <span className="normal-case tracking-normal text-charcoal-400">— {variant.color}</span>}</p>
              <div className="flex flex-wrap gap-3">
                {colors.map((v) => (
                  <button
                    key={v.color}
                    onClick={() => pick(null, v.color)}
                    title={v.color ?? ""}
                    aria-label={v.color ?? ""}
                    className={clsx("h-9 w-9 rounded-full ring-2 ring-offset-2 transition", variant?.color === v.color ? "ring-rose" : "ring-transparent hover:ring-rose/40")}
                    style={{ background: v.colorHex ?? "#ccc" }}
                  />
                ))}
              </div>
            </div>
          )}
          {simple && (
            <div>
              <p className="label">Option</p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => (setVariantId(v.id), setQty(1))}
                    className={clsx(
                      "rounded-full border px-4 py-2 text-sm transition",
                      variantId === v.id ? "border-plum bg-plum text-ivory" : "border-plum/20 bg-white hover:border-rose",
                      v.stock <= 0 && "line-through opacity-50",
                    )}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <p className={clsx("text-sm font-medium", stock <= 0 ? "text-red-600" : stock <= 5 ? "text-rose-700" : "text-forest")}>
        {stock <= 0 ? "Out of stock" : stock <= 5 ? `Only ${stock} left — order soon` : "In stock, ready to ship"}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <QtyStepper value={qty} max={stock} onChange={setQty} />
        <button className="btn-primary flex-1 py-3.5" disabled={stock <= 0} onClick={doAdd}>
          <ShoppingBag size={18} /> Add to Cart
        </button>
        <button
          className={clsx("grid h-12 w-12 place-items-center rounded-full border transition", wished ? "border-red-200 bg-red-50 text-red-500" : "border-plum/20 text-plum hover:border-rose")}
          onClick={async () => {
            if ((await toggle(product.id)) === "login") router.push(`/login?next=/product/${product.slug}`);
          }}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wished}
        >
          <Heart size={20} className={wished ? "fill-current" : ""} />
        </button>
      </div>
      <button
        className="btn-rose w-full py-4"
        disabled={stock <= 0}
        onClick={() => {
          if (doAdd()) {
            openDrawer(false);
            router.push("/checkout");
          }
        }}
      >
        <Zap size={18} /> Buy Now
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="grid grid-cols-3 gap-3 border-t border-plum/10 pt-6 text-center text-xs text-charcoal-400">
        <span className="flex flex-col items-center gap-2"><Truck className="text-rose-700" size={20} /> Free shipping over ₹999</span>
        <span className="flex flex-col items-center gap-2"><RotateCcw className="text-rose-700" size={20} /> Easy returns on nails</span>
        <span className="flex flex-col items-center gap-2"><ShieldCheck className="text-rose-700" size={20} /> Secure checkout</span>
      </div>
    </div>
  );
}
