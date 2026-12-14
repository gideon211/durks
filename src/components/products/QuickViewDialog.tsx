"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ShoppingCart, Loader2, CheckCircle2, Share2, Snowflake, Leaf } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/store/cartStore";
import { toast } from "sonner";
import {
  accents,
  calcDiscountPercent,
  categoryBySlug,
  CatalogProduct,
  formatPrice,
  isNew,
  isOutOfStock,
  normalizePacks,
  normalizedStatus,
  productImages,
} from "@/lib/catalog";

interface QuickViewDialogProps {
  product: CatalogProduct | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function QuickViewDialog({ product, open, onOpenChange }: QuickViewDialogProps) {
  const addToCart = useCartStore((s) => s.addToCart);

  const stablePacks = useMemo(() => {
    if (!product) return [];
    const packs = normalizePacks(product.packs, typeof product.price === "number" ? product.price : 0);
    if (packs.length) return packs;
    return typeof product.price === "number" ? [{ pack: 1, price: product.price, oldPrice: null }] : [];
  }, [product]);

  const [selectedPack, setSelectedPack] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (stablePacks.length) setSelectedPack(stablePacks[0].pack);
    setAdded(false);
    setIsLoading(false);
  }, [product, stablePacks]);

  const selected = stablePacks.find((p) => p.pack === selectedPack) ?? stablePacks[0];

  const handleAdd = useCallback(async () => {
    if (!product || !selected) return;
    setIsLoading(true);
    try {
      await addToCart(
        {
          id: product._id ?? product.id,
          name: product.name,
          image: productImages(product)[0],
          category: product.category,
          size: product.size,
          pack: selected.pack,
          packs: stablePacks,
          qty: 1,
        },
        selected.pack,
        1
      );
      setAdded(true);
      setTimeout(() => setAdded(false), 2200);
    } catch (err) {
      console.error("Add to cart error:", err);
      toast.error("Could not add item to cart");
    } finally {
      setIsLoading(false);
    }
  }, [addToCart, product, selected, stablePacks]);

  const handleShare = useCallback(async () => {
    if (!product) return;
    const url = `${window.location.origin}/products/${product.category || ""}?product=${encodeURIComponent(product.name)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, url });
      } catch {
        /* user cancelled */
      }
    } else {
      await navigator.clipboard.writeText(url);
      toast("Link copied!");
    }
  }, [product]);

  if (!product) return null;

  const cat = categoryBySlug(product.category);
  const accent = accents[cat?.accent ?? "forest"];
  const images = productImages(product);
  const status = normalizedStatus(product);
  const outOfStock = isOutOfStock(product);
  const newProduct = isNew(product);
  const discount = selected ? calcDiscountPercent(selected.oldPrice ?? 0, selected.price) : 0;
  const unitPrice = selected && selected.pack > 0 ? selected.price / selected.pack : selected?.price ?? 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl gap-0 overflow-hidden rounded-[1.5rem] border-0 bg-white p-0">
        <div className="grid max-h-[90vh] grid-cols-1 overflow-y-auto sm:grid-cols-2 sm:overflow-hidden">
          {/* Image */}
          <div className="relative aspect-[4/5] w-full bg-[#F4EFE4] sm:aspect-auto sm:h-full sm:min-h-[480px]">
            {images[0] ? (
              <Image
                src={images[0]}
                alt={product.name}
                fill
                className="object-cover"
                sizes="(max-width: 640px) 100vw, 50vw"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-muted-foreground">No image</div>
            )}
            {cat && (
              <span className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm ${accent.chip}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} />
                {cat.name}
              </span>
            )}
            {newProduct && (
              <span className="absolute right-3 top-3 rounded-full bg-forest px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                New
              </span>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col gap-4 p-5 sm:overflow-y-auto sm:p-6">
            <DialogHeader className="text-left">
              <DialogTitle className="font-heading text-xl font-bold leading-tight text-foreground">
                {product.name}
              </DialogTitle>
              <DialogDescription className="sr-only">Product details for {product.name}</DialogDescription>
            </DialogHeader>

            {product.description && (
              <p className="text-sm leading-relaxed text-neutral-charcoal/70">{product.description}</p>
            )}

            {Array.isArray(product.quickFacts) && product.quickFacts.length > 0 && (
              <ul className="space-y-1.5">
                {product.quickFacts.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-[13px] font-medium text-forest">
                    <Leaf className="h-3.5 w-3.5 text-fresh-lime" />
                    {f}
                  </li>
                ))}
              </ul>
            )}

            {product.ingredients && (
              <div className="rounded-xl bg-muted/70 px-3.5 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-charcoal/50">Key ingredients</p>
                <p className="mt-1 text-[13px] leading-relaxed text-neutral-charcoal/80">{product.ingredients}</p>
              </div>
            )}

            {Array.isArray(product.tags) && product.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {product.tags.map((t) => (
                  <span key={t} className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-neutral-charcoal/70">
                    {t}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-baseline gap-2">
              <span className="font-heading text-2xl font-bold text-foreground">
                {selected ? formatPrice(selected.price) : formatPrice(product.price ?? undefined)}
              </span>
              {selected && selected.oldPrice != null && selected.oldPrice !== selected.price && (
                <span className="text-sm font-medium text-gray-400 line-through">{formatPrice(selected.oldPrice)}</span>
              )}
              {discount > 0 && <span className="text-xs font-bold text-gold">-{discount}%</span>}
            </div>
            <p className="-mt-2 flex items-center gap-1.5 text-xs text-neutral-charcoal/50">
              <Snowflake className="h-3.5 w-3.5 text-ocean-teal/70" />
              {formatPrice(unitPrice)} / bottle · Stays fresh 3 days
            </p>

            {/* Packs */}
            {stablePacks.length > 0 && (
              <div className="flex gap-2" role="group" aria-label="Select pack">
                {stablePacks.map((p) => {
                  const active = p.pack === selectedPack;
                  return (
                    <button
                      key={p.pack}
                      type="button"
                      onClick={() => setSelectedPack(p.pack)}
                      aria-pressed={active}
                      className={`flex-1 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${
                        active ? "border-forest bg-forest text-white" : "border-forest/20 bg-white text-forest hover:border-forest/50"
                      }`}
                    >
                      {p.pack} pack
                    </button>
                  );
                })}
              </div>
            )}

            {status === "few packs left" && (
              <p className="text-xs font-semibold text-gold">Only a few packs left — order soon.</p>
            )}

            <div className="mt-auto flex flex-col gap-2">
              <Button
                onClick={handleAdd}
                disabled={isLoading || outOfStock}
                className={`h-11 w-full rounded-full font-bold ${added ? "bg-forest text-white hover:bg-forest" : ""}`}
                aria-live="polite"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : added ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Added to cart
                  </>
                ) : outOfStock ? (
                  "Out of stock"
                ) : (
                  <>
                    Add to cart <ShoppingCart className="h-4 w-4" />
                  </>
                )}
              </Button>
              <Button variant="ghost" onClick={handleShare} className="h-9 w-full rounded-full text-xs font-medium text-neutral-charcoal/70">
                <Share2 className="h-4 w-4" /> Share
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
