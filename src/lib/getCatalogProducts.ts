import connectDB from "@/lib/mongodb";
import Drink from "@/models/drinks";
import { DEV_PRODUCTS } from "@/lib/devCatalog";
import type { CatalogProduct } from "@/lib/catalog";

export async function getCatalogProducts(): Promise<CatalogProduct[]> {
  try {
    await connectDB();
    const drinks = await Drink.find(
      {},
      {
        name: 1,
        description: 1,
        category: 1,
        imageUrl: 1,
        image: 1,
        packs: 1,
        status: 1,
        available: 1,
        createdAt: 1,
      }
    )
      .sort({ createdAt: -1 })
      .lean();

    return JSON.parse(JSON.stringify(drinks)) as CatalogProduct[];
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[catalog] DB unavailable — using dev sample data.", error);
      return DEV_PRODUCTS;
    }
    console.error("[catalog] Failed to load products:", error);
    return [];
  }
}
