"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ShoppingCart, Loader2, CheckCircle2, Share2, Eye, Snowflake } from "lucide-react";
import { Button } from "./ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCartStore } from "@/store/cartStore";
import { toast } from "sonner";
import {
  calcDiscountPercent,
  formatPrice,
  isNew,
  isOutOfStock,
  normalizedStatus,
  PackEntry,
  productImages,
} from "@/lib/catalog";

interface ProductCardProps {
  id: string | number;
  name: string;
  description?: string;
  image?: string;
  images?: string[];
  price?: number;
  category?: string;
  size?: string;
  packs?: PackEntry[];
  status?: string;
  available?: boolean;
  createdAt?: string | number | Date;
  tags?: string[];
  quickFacts?: string[];
  ingredients?: string;
  onQuickView?: () => void;
}

interface CartProduct {
  id?: string | number;
  name?: string;
  price?: number;
  image?: string;
  category?: string;
  size?: string;
  pack?: number | string;
  packs?: PackEntry[];
  qty?: number;
}

function ProductCardInner({
  id,
  name,
  description,
  image,
  images,
  price = 0,
  category,
  size,
  packs = [],
  status,
  available,
  createdAt,
  quickFacts,
  onQuickView,
}: ProductCardProps) {
  const addToCart = useCartStore((s) => s.addToCart);

  const stablePacks = useMemo(() => {
    return Array.isArray(packs) && packs.length > 0
      ? packs.map((p) => ({
          pack: Number(p.pack) || 1,
          price: Number(p.price) || 0,
          oldPrice: p.oldPrice != null ? Number(p.oldPrice) : null,
        }))
      : [{ pack: 1, price: price || 0, oldPrice: null }];
  }, [packs, price]);

  const initialPack = stablePacks[0].pack;
  const initialPrice = stablePacks[0].price;

  const [selectedPack, setSelectedPack] = useState<number>(initialPack);
  const [selectedPrice, setSelectedPrice] = useState<number>(initialPrice);
  const [selectedOldPrice, setSelectedOldPrice] = useState<number | null>(stablePacks[0].oldPrice ?? null);
  const [isLoading, setIsLoading] = useState(false);
  const [addedMessage, setAddedMessage] = useState(false);

  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedPack(initialPack);
    setSelectedPrice(initialPrice);
    setSelectedOldPrice(stablePacks[0].oldPrice ?? null);
  }, [initialPack, initialPrice, stablePacks]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    };
  }, []);

  const handlePackChange = useCallback(
    (pack: number) => {
      setSelectedPack(pack);
      const found = stablePacks.find((p) => p.pack === pack) ?? stablePacks[0];
      setSelectedPrice(found.price);
      setSelectedOldPrice(found.oldPrice ?? null);
    },
    [stablePacks]
  );

  const handleAddToCart = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (isLoading) return;
      setIsLoading(true);

      const productToAdd: CartProduct = {
        id,
        name,
        image: productImages({ name, image, images } as never)[0],
        category,
        size,
        pack: selectedPack,
        packs: stablePacks,
        qty: 1,
      };

      try {
        await addToCart(productToAdd, selectedPack, 1);
        setAddedMessage(true);
        if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
        addedTimerRef.current = window.setTimeout(() => setAddedMessage(false), 2500);
      } catch (err) {
        console.error("Add to cart error:", err);
        try {
          toast.error("Could not add item to cart");
        } catch {
          /* noop */
        }
      } finally {
        setIsLoading(false);
      }
    },
    [addToCart, id, image, images, name, category, size, selectedPack, stablePacks, isLoading]
  );

  const handleShare = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const url = `${window.location.origin}/products/${category || ""}?product=${encodeURIComponent(name)}`;
      if (navigator.share) {
        try {
          await navigator.share({ title: name, url });
        } catch {
          /* user cancelled */
        }
      } else {
        await navigator.clipboard.writeText(url);
        toast("Link copied!");
      }
    },
    [name, category]
  );

  const openQuickView = useCallback(
    (e?: React.MouseEvent) => {
      e?.preventDefault();
      e?.stopPropagation();
      onQuickView?.();
    },
    [onQuickView]
  );

  const cardId = `product-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`;
  const outOfStock = isOutOfStock({ status, available } as never);
  const newProduct = isNew({ createdAt } as never);
  const imageList = productImages({ name, image, images } as never);
  const statusNorm = normalizedStatus({ status } as never);
  const unitPrice = selectedPack > 0 ? selectedPrice / selectedPack : selectedPrice;
  const discount = typeof selectedOldPrice === "number" ? calcDiscountPercent(selectedOldPrice, selectedPrice) : 0;

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    ...(description ? { description } : {}),
    ...(imageList[0] ? { image: imageList[0] } : {}),
    offers: {
      "@type": "Offer",
      price: stablePacks[0]?.price || price || 0,
      priceCurrency: "GHS",
      availability: outOfStock ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      url: `/products${category ? `/${category}` : ""}?product=${encodeURIComponent(name)}`,
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }} />
      <div
        id={cardId}
        className="group flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-black/10 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-16px_rgba(16,61,22,0.18)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_28px_56px_-28px_rgba(16,61,22,0.4)]"
      >
        {/* Image */}
        <button
          type="button"
          onClick={openQuickView}
          className="relative block aspect-[3/4] w-full overflow-hidden bg-[#F4EFE4] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
          aria-label={`Quick view ${name}`}
        >
          {imageList[0] ? (
            <Image
              src={imageList[0]}
              alt={name}
              fill
              className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">No image</div>
          )}

          {/* top-right: share */}
          <span
            role="button"
            tabIndex={0}
            onClick={handleShare}
            onKeyDown={(e) => e.key === "Enter" && handleShare(e as unknown as React.MouseEvent)}
            className="absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white opacity-0 backdrop-blur-sm transition-all duration-200 hover:bg-black/60 group-hover:opacity-100"
            aria-label={`Share ${name}`}
          >
            <Share2 className="h-4 w-4" />
          </span>

          {/* bottom-left: badges */}
          <div className="absolute inset-x-2.5 bottom-2.5 flex items-center gap-1.5">
            {newProduct && (
              <span className="inline-flex items-center rounded-full bg-forest px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                New
              </span>
            )}
            {discount > 0 && (
              <span className="inline-flex items-center rounded-full bg-sunny-yellow px-2 py-0.5 text-[10px] font-bold text-neutral-charcoal">
                -{discount}%
              </span>
            )}
            {statusNorm === "few packs left" && (
              <span className="inline-flex items-center rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-white">
                Few left
              </span>
            )}
            {size && (
              <span className="inline-flex items-center rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                {size}
              </span>
            )}
          </div>

          {/* quick view affordance */}
          <span className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-center gap-2 bg-forest/90 py-2.5 text-xs font-semibold text-white backdrop-blur-sm transition-transform duration-300 group-hover:translate-y-0">
            <Eye className="h-3.5 w-3.5" /> Quick view
          </span>

          {/* out-of-stock overlay */}
          {outOfStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-[2px]">
              <span className="rounded-full border border-forest/20 bg-white px-3 py-1 text-[11px] font-bold text-forest shadow">
                Out of stock
              </span>
            </div>
          )}
        </button>

        {/* Body */}
        <div className="flex flex-1 flex-col gap-2 p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-heading text-sm font-semibold leading-snug text-foreground line-clamp-2">{name}</h3>
            <Snowflake className="mt-0.5 h-4 w-4 shrink-0 text-ocean-teal/70" aria-hidden="true" />
          </div>

          {description && (
            <p className="line-clamp-1 text-[12.5px] leading-relaxed text-neutral-charcoal/60">{description}</p>
          )}

          {Array.isArray(quickFacts) && quickFacts.length > 0 && (
            <p className="line-clamp-1 text-[11.5px] font-medium text-forest/80">{quickFacts.join(" · ")}</p>
          )}

          <div className="mt-auto flex items-end justify-between pt-1">
            <div className="flex flex-col">
              <span className="font-heading text-base font-bold text-foreground">{formatPrice(selectedPrice)}</span>
              {typeof selectedOldPrice === "number" && selectedOldPrice !== selectedPrice && (
                <span className="text-[11px] font-medium text-gray-400 line-through">{formatPrice(selectedOldPrice)}</span>
              )}
              <span className="text-[11px] text-neutral-charcoal/50">
                {formatPrice(unitPrice)} / bottle
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {stablePacks.length <= 3 ? (
              <div className="flex gap-1.5" role="group" aria-label={`Select pack for ${name}`}>
                {stablePacks.map((p) => {
                  const active = p.pack === selectedPack;
                  return (
                    <button
                      key={p.pack}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handlePackChange(p.pack);
                      }}
                      aria-pressed={active}
                      className={`flex-1 rounded-full border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                        active
                          ? "border-forest bg-forest text-white"
                          : "border-forest/20 bg-white text-forest hover:border-forest/50"
                      }`}
                    >
                      {p.pack} pack
                    </button>
                  );
                })}
              </div>
            ) : (
              <Select value={String(selectedPack)} onValueChange={(val) => handlePackChange(Number(val))}>
                <SelectTrigger className="w-full justify-center rounded-full text-xs font-semibold" aria-label={`Select pack for ${name}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {stablePacks.map((p) => (
                    <SelectItem key={p.pack} value={String(p.pack)} className="justify-center">
                      {p.pack} pack — {formatPrice(p.price)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Button
              type="button"
              size="sm"
              onClick={handleAddToCart}
              className={`h-9 w-full justify-center gap-1.5 rounded-full text-xs font-bold ${
                addedMessage ? "bg-forest text-white hover:bg-forest" : ""
              }`}
              disabled={isLoading || outOfStock}
              aria-live="polite"
              aria-pressed={addedMessage}
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : addedMessage ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Added
                </>
              ) : outOfStock ? (
                "Out of stock"
              ) : (
                <>
                  Add to cart <ShoppingCart className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}

export const ProductCard = React.memo(ProductCardInner);
export default ProductCard;
