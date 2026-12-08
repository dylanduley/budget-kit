'use client';

import type { ReactElement } from 'react';

import { PageHeader } from '@budget-kit/ui';

import { ExpenseList } from '@/features/expenses/ExpenseList';
import { MonthNotes, MonthSwitcher } from '@/features/month/MonthSwitcher';
import { useBudget } from '@/state/BudgetProvider';

export function SpendingPage(): ReactElement {
  const budget = useBudget();

  if (budget.status === 'loading') {
    return (
      <>
        <PageHeader title="Spending" />
        <p>Loading your budget…</p>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Spending" subtitle="Every expense this month, newest first." actions={<MonthSwitcher />} />
      <MonthNotes />
      <ExpenseList />
    </>
  );
}
