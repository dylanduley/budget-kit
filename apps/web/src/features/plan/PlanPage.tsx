'use client';

import type { ReactElement } from 'react';

import { PageHeader } from '@budget-kit/ui';

import { getTotals } from '@/lib/budget';
import { MonthNotes, MonthSwitcher } from '@/features/month/MonthSwitcher';
import { useBudget } from '@/state/BudgetProvider';

import { CategoriesCard } from './CategoriesCard';
import { IncomeCard } from './IncomeCard';
import { ReadyToAssign } from './ReadyToAssign';

export function PlanPage(): ReactElement {
  const budget = useBudget();

  if (budget.status === 'loading') {
    return (
      <>
        <PageHeader title="Plan" />
        <p>Loading your budget…</p>
      </>
    );
  }

  const key = `${budget.viewedMonth}:${budget.generation}`;
  return (
    <>
      <PageHeader title="Plan" subtitle="Decide how much of your income goes to each category." actions={<MonthSwitcher />} />
      <MonthNotes />
      <ReadyToAssign totals={getTotals(budget.state)} onPlanPage />
      <IncomeCard key={`income:${key}`} />
      <CategoriesCard key={`categories:${key}`} />
    </>
  );
}
