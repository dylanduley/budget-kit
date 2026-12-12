'use client';

import type { ReactElement, ReactNode } from 'react';

import { SummaryBanner, type SummaryBannerTone } from '@budget-kit/ui';

import type { BudgetTotals } from '@/lib/budget';
import { formatMoney } from '@/lib/format';

export interface ReadyToAssignProps {
  totals: BudgetTotals;
  action?: ReactNode;
  /** The income field is right below on the Plan page, so the prompt points there. */
  onPlanPage?: boolean;
}

export function ReadyToAssign({ totals, action, onPlanPage = false }: ReadyToAssignProps): ReactElement {
  const { unplannedCents } = totals;
  let tone: SummaryBannerTone;
  let value: string;
  let description: string;
  if (!totals.hasIncome) {
    tone = 'neutral';
    value = 'Not set';
    description = onPlanPage
      ? 'Enter your monthly income below to get started.'
      : 'Enter your monthly income on the Plan page to get started.';
  } else if (unplannedCents > 0) {
    tone = 'positive';
    value = formatMoney(unplannedCents);
    description = 'Not assigned to a category yet.';
  } else if (unplannedCents === 0) {
    tone = 'zero';
    value = formatMoney(0);
    description = 'All of your income is assigned to categories.';
  } else {
    tone = 'negative';
    value = formatMoney(unplannedCents);
    description = `You've planned ${formatMoney(-unplannedCents)} more than your income. Lower a category to fix it.`;
  }
  return <SummaryBanner label="Ready to assign" value={value} description={description} tone={tone} action={action} />;
}
