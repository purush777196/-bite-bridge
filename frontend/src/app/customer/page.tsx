import { Suspense } from 'react';
import { CustomerDashboardView } from '@/features/customer/CustomerDashboardView';

export default function CustomerDashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading Customer Dashboard...</div>}>
      <CustomerDashboardView />
    </Suspense>
  );
}
