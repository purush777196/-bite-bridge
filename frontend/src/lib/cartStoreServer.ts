import { MOCK_FOOD_ITEMS } from '@/mocks/catalog';
import { MOCK_PLATFORM_SETTINGS } from '@/mocks/engagement';
import type { SelectedCustomization } from '@/types';

export interface ServerCartEntry {
  id: string;
  foodItemId: string;
  restaurantId: string;
  name: string;
  unitPrice: number;
  addonPrice: number;
  quantity: number;
  lineTotal: number;
  customizations: SelectedCustomization[];
  specialInstructions?: string;
}

export interface ServerCartSummary {
  userId: string;
  restaurantId: string | null;
  items: ServerCartEntry[];
  subtotal: number;
  deliveryFee: number;
  tax: number;
  total: number;
}

const carts = new Map<string, ServerCartEntry[]>();
const foodMap = new Map(MOCK_FOOD_ITEMS.map((f) => [f.id, f]));

function computeSummary(userId: string, items: ServerCartEntry[]): ServerCartSummary {
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const deliveryFee =
    subtotal === 0
      ? 0
      : subtotal >= MOCK_PLATFORM_SETTINGS.freeDeliveryThreshold
        ? 0
        : MOCK_PLATFORM_SETTINGS.baseDeliveryFee;
  const tax = Math.round(subtotal * (MOCK_PLATFORM_SETTINGS.gstRate / 100));
  return {
    userId,
    restaurantId: items[0]?.restaurantId ?? null,
    items,
    subtotal,
    deliveryFee,
    tax,
    total: subtotal + deliveryFee + tax,
  };
}

export function getServerCart(userId: string): ServerCartSummary {
  return computeSummary(userId, carts.get(userId) ?? []);
}

export function addToServerCart(
  userId: string,
  input: {
    foodItemId: string;
    quantity: number;
    customizations?: SelectedCustomization[];
    specialInstructions?: string;
    replaceRestaurant?: boolean;
  }
): { ok: true; cart: ServerCartSummary } | { ok: false; status: number; error: string } {
  const food = foodMap.get(input.foodItemId);
  if (!food) return { ok: false, status: 404, error: 'Food item not found.' };
  if (!food.isAvailable) return { ok: false, status: 400, error: 'Food item is currently unavailable.' };
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 25) {
    return { ok: false, status: 400, error: 'Quantity must be between 1 and 25.' };
  }

  const current = carts.get(userId) ?? [];
  if (current.length > 0 && current[0].restaurantId !== food.restaurantId && !input.replaceRestaurant) {
    return { ok: false, status: 409, error: 'Cart contains items from another restaurant.' };
  }

  const baseList =
    current.length > 0 && current[0].restaurantId !== food.restaurantId && input.replaceRestaurant
      ? []
      : [...current];

  // Authoritative server-side customization price calculation
  const selections = input.customizations ?? [];
  let addonPrice = 0;
  for (const cust of food.customizations ?? []) {
    const sel = selections.find((s) => s.customizationId === cust.id);
    if (cust.required && (!sel || sel.optionIds.length === 0)) {
      return { ok: false, status: 400, error: `Missing required customization: ${cust.name}` };
    }
    if (sel) {
      for (const optId of sel.optionIds) {
        const opt = cust.options.find((o) => o.id === optId);
        if (!opt) return { ok: false, status: 400, error: `Invalid option ${optId}` };
        addonPrice += opt.price;
      }
    }
  }

  const unitPrice = food.price;
  const lineTotal = (unitPrice + addonPrice) * input.quantity;
  const entry: ServerCartEntry = {
    id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    foodItemId: food.id,
    restaurantId: food.restaurantId,
    name: food.name,
    unitPrice,
    addonPrice,
    quantity: input.quantity,
    lineTotal,
    customizations: selections,
    specialInstructions: input.specialInstructions?.trim(),
  };

  baseList.push(entry);
  carts.set(userId, baseList);
  return { ok: true, cart: computeSummary(userId, baseList) };
}

export function updateServerCartQuantity(
  userId: string,
  entryId: string,
  quantity: number
): { ok: true; cart: ServerCartSummary } | { ok: false; status: number; error: string } {
  const current = carts.get(userId) ?? [];
  const idx = current.findIndex((c) => c.id === entryId);
  if (idx === -1) return { ok: false, status: 404, error: 'Cart item not found.' };
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 25) {
    return { ok: false, status: 400, error: 'Quantity must be between 0 and 25.' };
  }

  const next =
    quantity === 0
      ? current.filter((c) => c.id !== entryId)
      : current.map((c) =>
          c.id === entryId ? { ...c, quantity, lineTotal: (c.unitPrice + c.addonPrice) * quantity } : c
        );
  carts.set(userId, next);
  return { ok: true, cart: computeSummary(userId, next) };
}

export function clearOrRemoveServerCart(userId: string, entryId?: string): ServerCartSummary {
  if (!entryId) {
    carts.delete(userId);
    return computeSummary(userId, []);
  }
  const next = (carts.get(userId) ?? []).filter((c) => c.id !== entryId);
  carts.set(userId, next);
  return computeSummary(userId, next);
}
