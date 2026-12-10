'use client';

import type { ReactElement, ReactNode } from 'react';

import { SummaryBanner, type SummaryBannerTone } from '@budget-kit/ui';

import type { BudgetTotals } from '@/lib/budget';
import { formatMoney } from '@/lib/format';

export interface ReadyToAssignProps {
  totals: BudgetTotals;
  action?: ReactNode;
  /** On the Plan page the income field is right below, so the prompt says so. */
  onPlanPage?: boolean;
}

/** Income not yet given to a category, YNAB-style. */
export function ReadyToAssign({ totals, action, onPlanPage = false }: ReadyToAssignProps): ReactElement {
  const { unplannedCents } = totals;
  let tone: SummaryBannerTone;
  let value: string;
  let description: string;
  if (!totals.hasIncome) {
    tone = 'neutral';
    value = 'Not set';
    description = onPlanPage
      ? 'Enter your monthly income below, then give every dollar a job.'
      : 'Enter your monthly income on the Plan page, then give every dollar a job.';
  } else if (unplannedCents > 0) {
    tone = 'positive';
    value = formatMoney(unplannedCents);
    description = 'Not yet assigned to a category. Give these dollars a job.';
  } else if (unplannedCents === 0) {
    tone = 'zero';
    value = formatMoney(0);
    description = 'Every dollar has a job. Nicely done.';
  } else {
    tone = 'negative';
    value = formatMoney(unplannedCents);
    description = `Planned ${formatMoney(-unplannedCents)} more than your income. Lower a category to fix it.`;
  }
  return <SummaryBanner label="Ready to assign" value={value} description={description} tone={tone} action={action} />;
}
