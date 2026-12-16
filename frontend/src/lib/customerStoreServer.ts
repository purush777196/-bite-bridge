import { DEMO_USERS, MOCK_ADDRESSES } from '@/mocks/users';
import type { Address, User, UserPreferences } from '@/types';
import { generateId } from '@/utils';

const profiles = new Map<string, User>(
  DEMO_USERS.filter((u) => u.role === 'customer').map((u) => [u.id, { ...u }])
);

const addresses = new Map<string, Address>(MOCK_ADDRESSES.map((a) => [a.id, { ...a }]));

export function resolveActorId(req: Request): string | null {
  const headerId = req.headers.get('x-user-id')?.trim();
  if (headerId) return headerId;
  const url = new URL(req.url);
  return url.searchParams.get('userId')?.trim() || null;
}

export function getCustomerProfile(userId: string): User | null {
  return profiles.get(userId) ?? null;
}

export function updateCustomerProfile(
  userId: string,
  patch: { name?: string; phone?: string; preferences?: Partial<UserPreferences> }
): User | null {
  const existing = profiles.get(userId);
  if (!existing) return null;
  const basePrefs: UserPreferences = existing.preferences ?? {
    theme: 'light',
    notifications: true,
    language: 'en',
    currency: 'INR',
  };
  const updated: User = {
    ...existing,
    ...(patch.name ? { name: patch.name } : {}),
    ...(patch.phone ? { phone: patch.phone } : {}),
    ...(patch.preferences ? { preferences: { ...basePrefs, ...patch.preferences } } : {}),
  };
  profiles.set(userId, updated);
  return updated;
}

export function listCustomerAddresses(userId: string): Address[] {
  return Array.from(addresses.values()).filter((a) => a.userId === userId);
}

export function getAddressById(id: string): Address | null {
  return addresses.get(id) ?? null;
}

export function createCustomerAddress(
  userId: string,
  input: Omit<Address, 'id' | 'userId'>
): Address {
  if (input.isDefault) {
    for (const [key, addr] of addresses.entries()) {
      if (addr.userId === userId && addr.isDefault) {
        addresses.set(key, { ...addr, isDefault: false });
      }
    }
  }
  const created: Address = {
    ...input,
    id: generateId('addr-'),
    userId,
  };
  addresses.set(created.id, created);
  return created;
}

export function updateCustomerAddress(
  id: string,
  userId: string,
  patch: Partial<Omit<Address, 'id' | 'userId'>>
): Address | null {
  const existing = addresses.get(id);
  if (!existing || existing.userId !== userId) return null;
  if (patch.isDefault) {
    for (const [key, addr] of addresses.entries()) {
      if (addr.userId === userId && key !== id && addr.isDefault) {
        addresses.set(key, { ...addr, isDefault: false });
      }
    }
  }
  const updated: Address = { ...existing, ...patch };
  addresses.set(id, updated);
  return updated;
}

export function deleteCustomerAddress(id: string, userId: string): boolean {
  const existing = addresses.get(id);
  if (!existing || existing.userId !== userId) return false;
  return addresses.delete(id);
}
