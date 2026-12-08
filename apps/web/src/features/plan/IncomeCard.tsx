'use client';

import { useState } from 'react';
import type { ReactElement } from 'react';

import { Card, MoneyField } from '@budget-kit/ui';
import type { MoneyParseResult } from '@budget-kit/ui';

import { useBudget } from '@/state/BudgetProvider';

import { actionMessage, draftFromCents } from './actionMessage';

export function IncomeCard(): ReactElement | null {
  const budget = useBudget();
  const [draft, setDraft] = useState<number | null>(() =>
    budget.status === 'ready' ? draftFromCents(budget.state.incomeCents) : null,
  );
  const [error, setError] = useState<string | null>(null);
  if (budget.status !== 'ready') return null;
  const { actions } = budget;

  function handleChange(cents: number | null, result: MoneyParseResult): void {
    if (!result.ok) {
      setError(null);
      return;
    }
    setDraft(cents);
    try {
      actions.setIncome(cents ?? 0);
      setError(null);
    } catch (caught) {
      setError(actionMessage(caught));
    }
  }

  return (
    <Card title="Income" description="What you expect to earn this month. Everything you plan comes out of this.">
      <div className="max-w-sm">
        <MoneyField
          label="Monthly income (USD)"
          value={draft}
          error={error ?? undefined}
          validateOn="change"
          onChange={handleChange}
        />
      </div>
    </Card>
  );
}
