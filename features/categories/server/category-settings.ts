import "server-only";
import { db } from "@/shared/lib/db";
import { categorySettings } from "../db/category-schema";
import { categoryConfigs } from "../data/categories";
import { categoryColor } from "../lib/category-colors";
export async function getCategorySettings() {
  const defaults = categoryConfigs.map((c) => ({
    name: c.name,
    color: categoryColor(c.name),
    subcategories: c.subcategories,
  }));
  try {
    const stored = await db.select().from(categorySettings);
    return defaults.map((c) => stored.find((s) => s.name === c.name) || c);
  } catch (error) {
    const code =
      (error as { cause?: { code?: string }; code?: string }).cause?.code ||
      (error as { code?: string }).code;
    if (code !== "42P01") throw error;
    return defaults;
  }
}
