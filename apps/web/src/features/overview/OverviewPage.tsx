'use client';

import type { ReactElement } from 'react';

import { PageHeader } from '@budget-kit/ui';

import { Dashboard } from '@/features/dashboard/Dashboard';
import { MonthNotes, MonthSwitcher } from '@/features/month/MonthSwitcher';
import { useBudget } from '@/state/BudgetProvider';

export function OverviewPage(): ReactElement {
  const budget = useBudget();

  if (budget.status === 'loading') {
    return (
      <>
        <PageHeader title="Overview" />
        <p>Loading your budget…</p>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Overview" subtitle="Your money at a glance." actions={<MonthSwitcher />} />
      <MonthNotes />
      <Dashboard />
    </>
  );
}
