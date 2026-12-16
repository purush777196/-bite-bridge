import type { FoodItem, Restaurant } from '@/types';

export const ALLOWED_DIETARY_PREFERENCES = [
  'veg',
  'vegan',
  'high_protein',
  'gluten_free',
  'low_calorie',
  'keto',
] as const;

export type DietaryPreference = (typeof ALLOWED_DIETARY_PREFERENCES)[number];

export const DIETARY_LABELS: Array<{ id: DietaryPreference; label: string }> = [
  { id: 'veg', label: 'Veg Only' },
  { id: 'high_protein', label: 'High Protein' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'gluten_free', label: 'Gluten-Free' },
  { id: 'low_calorie', label: 'Low Calorie (≤450 kcal)' },
  { id: 'keto', label: 'Keto' },
];

const prefsByUser = new Map<string, DietaryPreference[]>();

export function getDietaryPreferences(userId: string): DietaryPreference[] {
  return [...(prefsByUser.get(userId) ?? [])];
}

export function saveDietaryPreferences(userId: string, prefs: DietaryPreference[]): DietaryPreference[] {
  const allowed = new Set<string>(ALLOWED_DIETARY_PREFERENCES);
  const unique = Array.from(new Set(prefs.filter((p) => allowed.has(p))));
  prefsByUser.set(userId, unique);
  return [...unique];
}

export function matchesDietaryPreferences(
  food: FoodItem,
  prefs: DietaryPreference[],
  restaurants?: Restaurant[]
): boolean {
  if (prefs.length === 0) return true;

  const restTags =
    restaurants?.find((r) => r.id === food.restaurantId)?.tags.map((t) => t.toLowerCase()) ?? [];
  const declared = new Set([
    ...food.tags.map((t) => t.toLowerCase()),
    ...restTags,
  ]);

  return prefs.every((pref) => {
    switch (pref) {
      case 'veg':
        return food.isVeg;
      case 'vegan':
        return food.isVeg && declared.has('vegan');
      case 'high_protein':
        return declared.has('high protein') || declared.has('high-protein');
      case 'gluten_free':
        return declared.has('gluten free') || declared.has('gluten-free');
      case 'low_calorie':
        return (food.calories !== undefined && food.calories <= 450) || declared.has('low calorie') || declared.has('calorie counted');
      case 'keto':
        return declared.has('keto');
      default:
        return true;
    }
  });
}
