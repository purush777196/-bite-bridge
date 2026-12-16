export const DEFAULT_MIN_PRICE = 0;
export const DEFAULT_MAX_PRICE = 600;

export function normalizePriceRange(minPrice: number, maxPrice: number): { min: number; max: number } {
  const safeMin = Number.isFinite(minPrice) ? Math.max(0, minPrice) : DEFAULT_MIN_PRICE;
  const safeMax = Number.isFinite(maxPrice) ? Math.max(safeMin, maxPrice) : DEFAULT_MAX_PRICE;
  return { min: safeMin, max: safeMax };
}

export function matchesPriceRange(price: number, minPrice: number, maxPrice: number): boolean {
  const { min, max } = normalizePriceRange(minPrice, maxPrice);
  return price >= min && price <= max;
}
