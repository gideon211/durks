// Shared catalog config for the storefront products experience.

export type AccentKey =
  | "forest"
  | "mango"
  | "lime"
  | "pink"
  | "yellow"
  | "teal"
  | "gold";

export const accents: Record<
  AccentKey,
  { dot: string; chip: string; text: string }
> = {
  forest: { dot: "bg-forest", chip: "bg-forest/10 text-forest", text: "text-forest" },
  mango: { dot: "bg-mango-orange", chip: "bg-mango-orange/15 text-mango-orange", text: "text-mango-orange" },
  lime: { dot: "bg-fresh-lime", chip: "bg-fresh-lime/15 text-fresh-lime", text: "text-fresh-lime" },
  pink: { dot: "bg-tropical-pink", chip: "bg-tropical-pink/15 text-tropical-pink", text: "text-tropical-pink" },
  yellow: { dot: "bg-sunny-yellow", chip: "bg-sunny-yellow/20 text-yellow-700", text: "text-yellow-700" },
  teal: { dot: "bg-ocean-teal", chip: "bg-ocean-teal/15 text-ocean-teal", text: "text-ocean-teal" },
  gold: { dot: "bg-gold", chip: "bg-gold/15 text-gold", text: "text-gold" },
};

export interface CatalogCategory {
  slug: string;
  name: string;
  description: string;
  accent: AccentKey;
}

// Canonical category slugs match the values stored in `product.category`.
export const catalogCategories: CatalogCategory[] = [
  { slug: "bundle", name: "Bundles", accent: "forest", description: "Curated juice packs to fit your quantity and dietary needs." },
  { slug: "pure-juice", name: "Pure Juices", accent: "mango", description: "Single strength juices and delicious juice blend combinations." },
  { slug: "cleanse", name: "Cleanse Juices", accent: "lime", description: "Cleanse your system regularly with powerful, carefully selected ingredients." },
  { slug: "shots", name: "Wellness Shots", accent: "pink", description: "Small but mighty potions of health. Let your shots do the waking up!" },
  { slug: "smoothies", name: "Smoothies", accent: "yellow", description: "Rich blends of powerful detoxing ingredients." },
  { slug: "flavor", name: "Flavors", accent: "teal", description: "Delicious juice blends for your specific health needs." },
  { slug: "cut-fruits", name: "Cut Fruits", accent: "mango", description: "Fresh fruit packs for snacks and desserts." },
  { slug: "gift-packs", name: "Gift Packs", accent: "gold", description: "Share the gift of health with beautifully curated packs." },
  { slug: "events", name: "Events", accent: "teal", description: "Bulk juice catering for weddings, festivals, and corporate events." },
];

export const categoryBySlug = (slug: string | undefined | null): CatalogCategory | undefined =>
  catalogCategories.find((c) => c.slug === slug);

export interface PackEntry {
  pack: number;
  price: number;
  oldPrice: number | null;
}

export interface CatalogProduct {
  _id?: string;
  id?: string | number;
  name: string;
  description?: string;
  imageUrl?: string;
  image?: string;
  images?: string[];
  price?: number | null;
  category?: string;
  size?: string;
  packs?: unknown;
  status?: string;
  available?: boolean;
  createdAt?: string | number | Date;
  tags?: string[];
  quickFacts?: string[];
  ingredients?: string;
}

export function formatPrice(p: number | undefined): string {
  const n = typeof p === "number" ? p : 0;
  return `₵${n.toFixed(2)}`;
}

export function calcDiscountPercent(oldPrice: number, price: number): number {
  if (!oldPrice || oldPrice <= 0 || oldPrice <= price) return 0;
  const pct = Math.round(((oldPrice - price) / oldPrice) * 100);
  return pct > 0 ? pct : 0;
}

/** Normalize the many shapes the backend may send for `packs`. Pure (no shared memo). */
export function normalizePacks(raw: unknown, fallbackPrice = 0): PackEntry[] {
  const out: PackEntry[] = [];

  const push = (pack: number, price: number, oldPrice: number | null) => {
    if (!Number.isNaN(pack) && !Number.isNaN(price)) {
      out.push({ pack, price, oldPrice: oldPrice == null || Number.isNaN(oldPrice) ? null : oldPrice });
    }
  };

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (item == null) continue;
      if (typeof item === "object" && "pack" in item && "price" in item) {
        const it = item as Record<string, unknown>;
        const oldRaw = it.oldPrice;
        const oldNum = oldRaw === undefined || oldRaw === null || oldRaw === "" ? null : Number(oldRaw);
        push(Number(it.pack), Number(it.price), oldNum);
      } else if (typeof item === "number") {
        push(item, fallbackPrice, null);
      } else if (typeof item === "string") {
        const trimmed = item.trim();
        if (!trimmed) continue;
        const sep = trimmed.includes(":") ? ":" : trimmed.includes("-") ? "-" : null;
        if (sep) {
          const [p, pr] = trimmed.split(sep).map((s) => s.trim());
          push(Number(p), Number(pr ?? fallbackPrice), null);
        } else {
          const packNum = Number(trimmed);
          if (!Number.isNaN(packNum)) push(packNum, fallbackPrice, null);
        }
      } else if (typeof item === "object") {
        const it = item as Record<string, unknown>;
        const oldRaw = it.oldPrice;
        const oldNum = oldRaw === undefined || oldRaw === null || oldRaw === "" ? null : Number(oldRaw);
        push(Number(it.pack ?? it.size ?? it.qty), Number(it.price ?? it.amount ?? fallbackPrice), oldNum);
      }
    }
    return out;
  }

  if (raw && typeof raw === "object") {
    const entries = Object.entries(raw as Record<string, unknown>);
    for (const [k, v] of entries) {
      push(Number(k), Number(v), null);
    }
    return out;
  }

  if (typeof raw === "number") {
    push(raw, fallbackPrice, null);
    return out;
  }

  if (typeof raw === "string") {
    const s = raw.trim();
    if (!s) return out;
    try {
      return normalizePacks(JSON.parse(s), fallbackPrice);
    } catch {
      const parts = s.split(",").map((p) => p.trim()).filter(Boolean);
      for (const part of parts) {
        const sep = part.includes(":") ? ":" : part.includes("-") ? "-" : null;
        if (sep) {
          const [p, pr] = part.split(sep).map((x) => x.trim());
          push(Number(p), Number(pr ?? fallbackPrice), null);
        } else {
          const packNum = Number(part);
          if (!Number.isNaN(packNum)) push(packNum, fallbackPrice, null);
        }
      }
      return out;
    }
  }

  return out;
}

/** Lowest pack price — the "from" price used for sorting and price-band filtering. */
export function minPrice(product: CatalogProduct): number {
  const packs = normalizePacks(product.packs);
  if (packs.length) return Math.min(...packs.map((p) => p.price));
  return typeof product.price === "number" ? product.price : 0;
}

export function productImages(product: CatalogProduct): string[] {
  const list = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  if (list.length) return list;
  const single = product.imageUrl ?? product.image;
  return single ? [single] : [];
}

export function normalizedStatus(product: CatalogProduct): string {
  return (product.status ?? "active").toLowerCase();
}

/** Products the public storefront should ever render. */
export function isVisibleProduct(product: CatalogProduct): boolean {
  const s = normalizedStatus(product);
  if (s === "inactive" || s === "hidden" || s === "draft") return false;
  return true;
}

export function isOutOfStock(product: CatalogProduct): boolean {
  return normalizedStatus(product) === "out of stock" || product.available === false;
}

export function isNew(product: CatalogProduct): boolean {
  if (!product.createdAt) return false;
  const t = new Date(product.createdAt).getTime();
  if (Number.isNaN(t)) return false;
  return Date.now() - t < 30 * 24 * 60 * 60 * 1000;
}
