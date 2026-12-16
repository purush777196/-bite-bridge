import { MOCK_DELAY } from '@/constants';
import { usePlatformStore } from '@/stores/platformStore';
import { sleep } from '@/utils';

/**
 * Backend-ready service abstraction layer.
 * In production, replace each method's store read/write with REST API calls
 * matching API_ENDPOINTS in src/constants/index.ts.
 */
export const mockApiService = {
  async fetchRestaurants(filters?: { query?: string; cuisine?: string; onlyOpen?: boolean }) {
    await sleep(MOCK_DELAY / 2);
    const { restaurants } = usePlatformStore.getState();
    return restaurants.filter((r) => {
      if (filters?.onlyOpen && !r.isOpen) return false;
      if (filters?.cuisine && filters.cuisine !== 'All' && !r.cuisine.includes(filters.cuisine)) return false;
      if (filters?.query) {
        const q = filters.query.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.cuisine.some((c) => c.toLowerCase().includes(q))
        );
      }
      return true;
    });
  },

  async fetchFoodItems(filters?: { query?: string; restaurantId?: string; isVegOnly?: boolean }) {
    await sleep(MOCK_DELAY / 2);
    const { foodItems } = usePlatformStore.getState();
    return foodItems.filter((item) => {
      if (filters?.restaurantId && item.restaurantId !== filters.restaurantId) return false;
      if (filters?.isVegOnly && !item.isVeg) return false;
      if (filters?.query) {
        const q = filters.query.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  },

  async submitPartnerInquiry(payload: { type: 'restaurant' | 'delivery'; name: string; email: string; phone: string; city: string }) {
    await sleep(MOCK_DELAY);
    return {
      ok: true,
      referenceId: `APP-${Date.now().toString().slice(-6)}`,
      message: `Thank you ${payload.name}! Our ${payload.city} onboarding team received your ${payload.type} partner application.`,
    };
  },

  async submitContactForm(payload: { name: string; email: string; subject: string; message: string }) {
    await sleep(MOCK_DELAY);
    return {
      ok: true,
      ticketRef: `MSG-${Date.now().toString().slice(-5)}`,
      message: `Thanks ${payload.name}, we received "${payload.subject}" and will respond to ${payload.email} shortly.`,
    };
  },
};
