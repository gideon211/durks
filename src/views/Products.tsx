"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle, Phone, Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import ProductCardSkeleton from "@/components/ProductCardSkeleton";
import QuickViewDialog from "@/components/products/QuickViewDialog";
import { getProducts } from "@/api/products";
import { DEV_PRODUCTS } from "@/lib/devCatalog";
import {
  accents,
  catalogCategories,
  CatalogProduct,
  categoryBySlug,
  isOutOfStock,
  isVisibleProduct,
  minPrice,
  normalizePacks,
  PackEntry,
} from "@/lib/catalog";

const PAGE_SIZE = 12;

const PRICE_BANDS = [
  { id: "p1", label: "Under ₵25", min: 0, max: 25 },
  { id: "p2", label: "₵25 – ₵50", min: 25, max: 50 },
  { id: "p3", label: "₵50 – ₵100", min: 50, max: 100 },
  { id: "p4", label: "₵100+", min: 100, max: Infinity },
];

const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

const FAQS = [
  {
    question: "How long do the juices stay fresh?",
    answer:
      "Fresh natural juices last 3 days in the refrigerator. Without preservatives, they are best kept frozen and can last up to 3 months.",
  },
  {
    question: "Do you deliver across Accra?",
    answer:
      "Yes, we deliver across Accra daily. Order online and choose a delivery date and time at checkout.",
  },
  {
    question: "Do you handle events and bulk orders?",
    answer:
      "Yes, we cater for weddings, festivals and corporate events, and offer bulk and white-label services starting from 300 bottles.",
  },
  {
    question: "How can I pay?",
    answer: "We accept card payments online through Paystack and cash on delivery.",
  },
];

function extractProducts(data: unknown): CatalogProduct[] {
  const d = data as { drinks?: CatalogProduct[] } | CatalogProduct[];
  return Array.isArray(d)
    ? d
    : Array.isArray((d as { drinks?: CatalogProduct[] })?.drinks)
      ? ((d as { drinks: CatalogProduct[] }).drinks as CatalogProduct[])
      : [];
}

function productKey(p: CatalogProduct): string {
  return String(p._id ?? p.id ?? p.name);
}

function timestamp(p: CatalogProduct): number {
  if (!p.createdAt) return 0;
  const t = new Date(p.createdAt).getTime();
  return Number.isNaN(t) ? 0 : t;
}

export default function Products({ initialProducts }: { initialProducts?: CatalogProduct[] } = {}): JSX.Element {
  const { category: urlCategory } = useParams<{ category?: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const productParam = searchParams?.get("product") ?? null;

  const [activeCategory, setActiveCategory] = useState<string>(urlCategory ?? "all");
  const [search, setSearch] = useState<string>(searchParams?.get("search") ?? "");
  const [sort, setSort] = useState<string>(searchParams?.get("sort") ?? "featured");

  const [selectedPriceBands, setSelectedPriceBands] = useState<string[]>([]);
  const [selectedPackSizes, setSelectedPackSizes] = useState<number[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [inStockOnly, setInStockOnly] = useState(false);

  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [quickViewProduct, setQuickViewProduct] = useState<CatalogProduct | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const shuffleSeedRef = useRef<number>(Date.now());
  const gridTopRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const { data: raw = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      try {
        const data = await getProducts();
        return extractProducts(data);
      } catch (e) {
        // Dev-only fallback so the storefront can be previewed without MongoDB.
        if (process.env.NODE_ENV !== "production") {
          console.warn("[products] API unavailable — using dev sample data.", e);
          return DEV_PRODUCTS;
        }
        throw e;
      }
    },
    initialData: initialProducts && initialProducts.length > 0 ? initialProducts : undefined,
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
  });

  const products = useMemo(() => raw.filter(isVisibleProduct), [raw]);

  // Keep the URL category in sync when the route changes.
  useEffect(() => {
    setActiveCategory(urlCategory ?? "all");
    setVisibleCount(PAGE_SIZE);
  }, [urlCategory]);

  const packSizes = useMemo(() => {
    const set = new Set<number>();
    for (const p of products) for (const pack of normalizePacks(p.packs)) set.add(pack.pack);
    return Array.from(set).sort((a, b) => a - b);
  }, [products]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) for (const t of p.tags ?? []) set.add(t);
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    let list = products;

    if (activeCategory !== "all") list = list.filter((p) => p.category === activeCategory);

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((p) =>
        [p.name, p.description, p.category, ...(p.tags ?? [])].some((v) =>
          (v ?? "").toLowerCase().includes(q)
        )
      );
    }

    if (selectedPriceBands.length) {
      list = list.filter((p) => {
        const mp = minPrice(p);
        return selectedPriceBands.some((id) => {
          const band = PRICE_BANDS.find((b) => b.id === id);
          return band ? mp >= band.min && mp < band.max : false;
        });
      });
    }

    if (selectedPackSizes.length) {
      list = list.filter((p) =>
        normalizePacks(p.packs).some((pack) => selectedPackSizes.includes(pack.pack))
      );
    }

    if (selectedTags.length) {
      list = list.filter((p) => (p.tags ?? []).some((t) => selectedTags.includes(t)));
    }

    if (inStockOnly) list = list.filter((p) => !isOutOfStock(p));

    return list;
  }, [products, activeCategory, search, selectedPriceBands, selectedPackSizes, selectedTags, inStockOnly]);

  const sortedProducts = useMemo(() => {
    const list = filteredProducts.slice();
    if (sort === "price-asc") list.sort((a, b) => minPrice(a) - minPrice(b));
    else if (sort === "price-desc") list.sort((a, b) => minPrice(b) - minPrice(a));
    else if (sort === "newest") list.sort((a, b) => timestamp(b) - timestamp(a));
    else if (sort === "featured" && activeCategory === "all") {
      let seed = shuffleSeedRef.current || 1;
      for (let i = list.length - 1; i > 0; i--) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const j = Math.floor((seed / 4294967296) * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    }
    return list;
  }, [filteredProducts, sort, activeCategory]);

  const visibleProducts = useMemo(() => sortedProducts.slice(0, visibleCount), [sortedProducts, visibleCount]);

  // Reset pagination whenever the query changes.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeCategory, search, sort, selectedPriceBands, selectedPackSizes, selectedTags, inStockOnly]);

  const updateUrl = useCallback(
    (cat: string, q: string, s: string) => {
      const params = new URLSearchParams();
      if (q.trim()) params.set("search", q.trim());
      if (s && s !== "featured") params.set("sort", s);
      const path = cat && cat !== "all" ? `/products/${cat}` : "/products";
      const qs = params.toString();
      router.replace(qs ? `${path}?${qs}` : path, { scroll: false });
    },
    [router]
  );

  // Debounced URL write for search/sort typing.
  useEffect(() => {
    const t = setTimeout(() => updateUrl(activeCategory, search, sort), 400);
    return () => clearTimeout(t);
  }, [search, sort, activeCategory, updateUrl]);

  const handleCategoryChange = useCallback(
    (slug: string) => {
      setActiveCategory(slug);
      setVisibleCount(PAGE_SIZE);
      updateUrl(slug, search, sort);
      requestAnimationFrame(() => {
        gridTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    },
    [search, sort, updateUrl]
  );

  // Deep-link highlight for ?product=…
  useEffect(() => {
    if (!productParam || visibleProducts.length === 0) return;
    const id = `product-${productParam.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`;
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-2", "ring-forest", "rounded-[1.5rem]");
      setTimeout(() => {
        el.classList.remove("ring-2", "ring-forest");
      }, 3000);
    });
  }, [productParam, visibleProducts]);

  // Infinite scroll sentinel.
  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisibleCount((prev) => Math.min(sortedProducts.length, prev + PAGE_SIZE));
          }
        }
      },
      { root: null, rootMargin: "400px", threshold: 0.01 }
    );
    const obs = observerRef.current;
    if (sentinelRef.current) obs.observe(sentinelRef.current);
    return () => obs.disconnect();
  }, [sortedProducts.length]);

  const activeCategoryMeta = categoryBySlug(activeCategory);
  const hasActiveFilters =
    selectedPriceBands.length > 0 ||
    selectedPackSizes.length > 0 ||
    selectedTags.length > 0 ||
    inStockOnly ||
    activeCategory !== "all";

  const clearAllFilters = useCallback(() => {
    setSelectedPriceBands([]);
    setSelectedPackSizes([]);
    setSelectedTags([]);
    setInStockOnly(false);
    setSearch("");
    if (activeCategory !== "all") setActiveCategory("all");
  }, [activeCategory]);

  const toggleInArray = <T,>(arr: T[], value: T): T[] =>
    arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

  const filterPanel = (
    <div className="flex flex-col gap-5">
      {packSizes.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-charcoal/50">Pack size</p>
          <div className="flex flex-col gap-2">
            {packSizes.map((size) => (
              <label key={size} className="flex cursor-pointer items-center gap-2.5 text-sm text-neutral-charcoal/80">
                <Checkbox
                  checked={selectedPackSizes.includes(size)}
                  onCheckedChange={() => setSelectedPackSizes((prev) => toggleInArray(prev, size))}
                />
                {size} pack
              </label>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-charcoal/50">Price</p>
        <div className="flex flex-col gap-2">
          {PRICE_BANDS.map((band) => (
            <label key={band.id} className="flex cursor-pointer items-center gap-2.5 text-sm text-neutral-charcoal/80">
              <Checkbox
                checked={selectedPriceBands.includes(band.id)}
                onCheckedChange={() => setSelectedPriceBands((prev) => toggleInArray(prev, band.id))}
              />
              {band.label}
            </label>
          ))}
        </div>
      </div>

      {allTags.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-charcoal/50">Dietary</p>
          <div className="flex flex-col gap-2">
            {allTags.map((tag) => (
              <label key={tag} className="flex cursor-pointer items-center gap-2.5 text-sm text-neutral-charcoal/80">
                <Checkbox
                  checked={selectedTags.includes(tag)}
                  onCheckedChange={() => setSelectedTags((prev) => toggleInArray(prev, tag))}
                />
                {tag}
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-black/5 pt-4">
        <Label htmlFor="in-stock" className="cursor-pointer text-sm font-medium text-neutral-charcoal/80">
          In stock only
        </Label>
        <Switch id="in-stock" checked={inStockOnly} onCheckedChange={setInStockOnly} />
      </div>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={clearAllFilters} className="self-start text-xs text-neutral-charcoal/60">
          Clear all filters
        </Button>
      )}
    </div>
  );

  return (
    <section className="bg-white">
      {/* ─── Header ─── */}
      <div className="container mx-auto px-4 pb-4 pt-8 sm:px-6 md:pt-10 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-[13px] text-neutral-charcoal/50">
          <Link href="/" className="transition-colors hover:text-forest">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/products" className="transition-colors hover:text-forest">
            Shop
          </Link>
          {activeCategoryMeta && (
            <>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-forest">{activeCategoryMeta.name}</span>
            </>
          )}
        </nav>
        <h1 className="max-w-2xl text-balance text-4xl font-extrabold leading-[1.05] tracking-tight text-neutral-charcoal sm:text-5xl">
          {activeCategoryMeta ? activeCategoryMeta.name : "Shop all juices"}
        </h1>
      </div>

      {/* ─── Sticky category rail ─── */}
      <div className="sticky top-16 z-40 border-b border-black/5 bg-white/95 backdrop-blur md:top-20">
        <div className="container mx-auto flex gap-2 overflow-x-auto px-4 py-3 no-scrollbar sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => handleCategoryChange("all")}
            aria-pressed={activeCategory === "all"}
            className={`shrink-0 rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors ${
              activeCategory === "all"
                ? "border-forest bg-forest text-white"
                : "border-black/10 bg-white text-neutral-charcoal/70 hover:border-forest/40 hover:text-forest"
            }`}
          >
            All products
          </button>
          {catalogCategories.map((cat) => {
            const a = accents[cat.accent];
            const active = activeCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => handleCategoryChange(cat.slug)}
                aria-pressed={active}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors ${
                  active
                    ? "border-forest bg-forest text-white"
                    : "border-black/10 bg-white text-neutral-charcoal/70 hover:border-forest/40 hover:text-forest"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-white" : a.dot}`} />
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Toolbar ─── */}
      <div ref={gridTopRef} className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 border-b border-black/5 py-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-charcoal/40" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search juices, smoothies, shots…"
              className="h-11 rounded-full border-black/10 bg-white pl-10 pr-10 text-sm shadow-none focus-visible:ring-forest/30"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-neutral-charcoal/40 hover:text-forest"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger className="h-11 w-[170px] rounded-full border-black/10 bg-white text-sm font-medium shadow-none focus:ring-forest/30">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Desktop filter popover */}
            <div className="hidden lg:block">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="h-11 gap-2 rounded-full border-black/10 bg-white text-sm font-medium">
                    <SlidersHorizontal className="h-4 w-4" />
                    Filters
                    {hasActiveFilters && <span className="h-1.5 w-1.5 rounded-full bg-gold" />}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-72 rounded-2xl border-black/5 p-5">
                  {filterPanel}
                </PopoverContent>
              </Popover>
            </div>

            {/* Mobile filter sheet */}
            <div className="lg:hidden">
              <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="h-11 gap-2 rounded-full border-black/10 bg-white text-sm font-medium">
                    <SlidersHorizontal className="h-4 w-4" />
                    Filters
                    {hasActiveFilters && <span className="h-1.5 w-1.5 rounded-full bg-gold" />}
                  </Button>
                </SheetTrigger>
                <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-3xl">
                  <SheetHeader className="text-left">
                    <SheetTitle>Filters</SheetTitle>
                    <SheetDescription>Narrow down the juices you&apos;re looking for.</SheetDescription>
                  </SheetHeader>
                  <div className="mt-4 pb-8">{filterPanel}</div>
                  <div className="sticky bottom-0 -mx-6 border-t border-black/5 bg-white px-6 py-3">
                    <Button className="w-full rounded-full" onClick={() => setFiltersOpen(false)}>
                      Show {sortedProducts.length} {sortedProducts.length === 1 ? "juice" : "products"}
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>

        {/* Applied filter chips */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 py-3">
            {activeCategory !== "all" && activeCategoryMeta && (
              <Chip label={activeCategoryMeta.name} onRemove={() => handleCategoryChange("all")} />
            )}
            {selectedPriceBands.map((id) => {
              const band = PRICE_BANDS.find((b) => b.id === id);
              return band ? (
                <Chip key={id} label={band.label} onRemove={() => setSelectedPriceBands((p) => p.filter((x) => x !== id))} />
              ) : null;
            })}
            {selectedPackSizes.map((s) => (
              <Chip key={s} label={`${s} pack`} onRemove={() => setSelectedPackSizes((p) => p.filter((x) => x !== s))} />
            ))}
            {selectedTags.map((t) => (
              <Chip key={t} label={t} onRemove={() => setSelectedTags((p) => p.filter((x) => x !== t))} />
            ))}
            {inStockOnly && <Chip label="In stock only" onRemove={() => setInStockOnly(false)} />}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-medium text-neutral-charcoal/50 underline underline-offset-2 hover:text-forest"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* ─── Results ─── */}
      <div className="container mx-auto px-4 pb-10 sm:px-6 lg:px-8">
        <p className="pb-4 text-sm text-neutral-charcoal/50">
          {isLoading ? "Loading…" : `${sortedProducts.length} ${sortedProducts.length === 1 ? "product" : "products"}`}
        </p>

        {isError && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>
              <strong className="font-semibold">Couldn&apos;t load products.</strong>{" "}
              {error instanceof Error ? error.message : "Please try again."}
            </span>
            <Button onClick={() => refetch()} size="sm" className="rounded-full bg-red-600 text-white">
              Retry
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: PAGE_SIZE }).map((_, idx) => (
              <ProductCardSkeleton key={idx} />
            ))}
          </div>
        ) : sortedProducts.length === 0 ? (
          <div className="rounded-[1.5rem] border border-dashed border-black/10 py-16 text-center">
            <p className="text-lg font-semibold text-neutral-charcoal">No juices match your search</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-charcoal/55">
              Try a different search, or clear your filters to browse the full range.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Button onClick={clearAllFilters} className="rounded-full">
                Clear filters
              </Button>
              <Button variant="outline" onClick={() => handleCategoryChange("pure-juice")} className="rounded-full border-black/10 bg-white">
                Browse Pure Juices
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {visibleProducts.map((product) => {
                const finalPacks: PackEntry[] = (() => {
                  const packs = normalizePacks(product.packs, typeof product.price === "number" ? product.price : 0);
                  if (packs.length) return packs;
                  return typeof product.price === "number"
                    ? [{ pack: 1, price: product.price, oldPrice: null }]
                    : [];
                })();

                return (
                  <ProductCard
                    key={productKey(product)}
                    id={product._id ?? product.id ?? productKey(product)}
                    name={product.name}
                    description={product.description}
                    image={product.imageUrl ?? product.image}
                    images={product.images}
                    price={product.price ?? undefined}
                    category={product.category}
                    size={product.size}
                    packs={finalPacks}
                    status={product.status}
                    available={product.available}
                    createdAt={product.createdAt}
                    tags={product.tags}
                    quickFacts={product.quickFacts}
                    ingredients={product.ingredients}
                    onQuickView={() => setQuickViewProduct(product)}
                  />
                );
              })}
            </div>

            <div ref={sentinelRef} className="h-6" />

            {visibleProducts.length < sortedProducts.length && (
              <div className="py-6 text-center">
                <Button
                  onClick={() => setVisibleCount((v) => Math.min(sortedProducts.length, v + PAGE_SIZE))}
                  variant="outline"
                  className="rounded-full border-black/10 bg-white"
                >
                  Load more
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {/* ─── FAQ ─── */}
      <div className="container mx-auto max-w-3xl px-4 py-16 sm:px-6 md:py-20">
        <div className="mb-10 text-center">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-forest/70">Good to know</p>
          <h2 className="text-3xl font-extrabold tracking-tight text-neutral-charcoal sm:text-4xl">
            Frequently asked questions
          </h2>
        </div>

        <Accordion type="single" collapsible className="space-y-3">
          {FAQS.map((faq, index) => (
            <AccordionItem
              key={index}
              value={`item-${index}`}
              className="overflow-hidden rounded-2xl border border-forest/10 bg-white px-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-colors data-[state=open]:border-forest/25"
            >
              <AccordionTrigger className="py-4 text-sm font-semibold tracking-tight text-neutral-charcoal hover:text-forest hover:no-underline [&>svg]:text-forest [&[data-state=open]>svg]:text-gold sm:text-base">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="pb-4 text-sm leading-relaxed text-neutral-charcoal/60">{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <div className="mt-8 rounded-2xl bg-forest px-6 py-8 text-center sm:px-10">
          <h3 className="text-xl font-bold text-white sm:text-2xl">Still have a question?</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-white/70">
            Call or message us and we&apos;ll get back to you.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href="tel:+233202427880"
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-forest transition-colors hover:bg-gold hover:text-white"
            >
              <Phone className="h-4 w-4" /> Call us
            </a>
            <a
              href="https://wa.me/233202427880"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-gold/90"
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
          </div>
        </div>
      </div>

      <QuickViewDialog
        product={quickViewProduct}
        open={quickViewProduct !== null}
        onOpenChange={(open) => {
          if (!open) setQuickViewProduct(null);
        }}
      />
    </section>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-forest/5 px-3 py-1 text-xs font-medium text-forest">
      {label}
      <button type="button" onClick={onRemove} aria-label={`Remove ${label}`} className="text-forest/60 hover:text-forest">
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}
