import type { FoodItem } from '@/types';

export const COMMON_ALLERGENS = ['Dairy', 'Nuts', 'Gluten', 'Soy', 'Eggs', 'Shellfish'] as const;

export type AllergenDisclosure =
  | { status: 'declared'; allergens: string[] }
  | { status: 'unknown'; allergens: [] };

export function getAllergenDisclosure(food: FoodItem): AllergenDisclosure {
  const list = (food.allergens ?? []).map((a) => a.trim()).filter(Boolean);
  if (list.length === 0) {
    return { status: 'unknown', allergens: [] };
  }
  return { status: 'declared', allergens: list };
}

export function matchesAllergenExclusion(
  food: FoodItem,
  excludedAllergens: string[],
  hideUnknown = false
): boolean {
  const disclosure = getAllergenDisclosure(food);
  if (disclosure.status === 'unknown') {
    return !hideUnknown;
  }
  if (excludedAllergens.length === 0) return true;
  const excludedSet = new Set(excludedAllergens.map((a) => a.toLowerCase()));
  return !disclosure.allergens.some((a) => excludedSet.has(a.toLowerCase()));
}
