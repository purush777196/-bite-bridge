'use client';

import { useEffect, type ReactNode } from 'react';
import { Toaster } from 'sonner';
import { useAuthStore } from '@/stores/authStore';

export function AppProviders({ children }: { children: ReactNode }) {
  const theme = useAuthStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <>
      {children}
      <Toaster richColors position="top-right" toastOptions={{ duration: 3500 }} />
    </>
  );
}
