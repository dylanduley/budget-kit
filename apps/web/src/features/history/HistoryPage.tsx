'use client';

import type { ReactElement } from 'react';

import { PageHeader } from '@budget-kit/ui';

import { BackupCard } from '@/features/history/BackupCard';
import { DeleteAllData } from '@/features/history/DeleteAllData';
import { HistoryInsights } from '@/features/history/HistoryInsights';
import { MonthsTable } from '@/features/history/MonthsTable';
import { useBudget } from '@/state/BudgetProvider';

export function HistoryPage(): ReactElement {
  const budget = useBudget();

  if (budget.status === 'loading') {
    return (
      <>
        <PageHeader title="History" />
        <p>Loading your budget…</p>
      </>
    );
  }

  return (
    <>
      <PageHeader title="History" subtitle="How every month you have tracked turned out." />
      <HistoryInsights />
      <MonthsTable />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <BackupCard />
        <DeleteAllData />
      </div>
    </>
  );
}
