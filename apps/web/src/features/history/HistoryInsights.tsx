'use client';

import type { ReactElement } from 'react';

import { BarChart, Card, Stat } from '@budget-kit/ui';

import { formatMonth, sumCents } from '@/lib/budget';
import { formatMoney } from '@/lib/format';
import { monthSummaries } from '@/lib/months';
import { useBudget } from '@/state/BudgetProvider';

const CHART_MONTHS = 6;

export function HistoryInsights(): ReactElement | null {
  const budget = useBudget();
  if (budget.status !== 'ready') return null;

  const summaries = monthSummaries(budget.book, budget.currentMonth);
  const withIncome = summaries.filter((s) => s.hasIncome);
  const totalSpent = sumCents(summaries.map((s) => s.spentCents));
  const averageSpent = summaries.length === 0 ? 0 : Math.floor(totalSpent / summaries.length);
  const saved = sumCents(withIncome.map((s) => s.leftToSpendCents));
  const chartMonths = summaries.slice(0, CHART_MONTHS).reverse();

  return (
    <>
      <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-3">
        <li>
          <Stat variant="tile" icon="calendar" label="Months tracked" value={String(summaries.length)} />
        </li>
        <li>
          <Stat variant="tile" icon="spending" label="Average spent a month" value={formatMoney(averageSpent)} />
        </li>
        <li>
          <Stat
            variant="tile"
            icon="wallet"
            label="Income left over, all months"
            value={withIncome.length === 0 ? 'Not set' : formatMoney(saved)}
            tone={saved < 0 ? 'bad' : 'neutral'}
            change={saved < 0 ? `Spent ${formatMoney(-saved)} more than you earned` : undefined}
          />
        </li>
      </ul>
      <Card title="Income and spending" description={`The last ${Math.min(summaries.length, CHART_MONTHS)} months.`}>
        <BarChart
          label="Income and spending by month"
          series={[
            { name: 'Income', colorIndex: 1 },
            { name: 'Spent', colorIndex: 0 },
          ]}
          groups={chartMonths.map((s) => ({
            id: s.month,
            label: `${formatMonth(s.month).slice(0, 3)} '${s.month.slice(2, 4)}`,
            values: [s.incomeCents, s.spentCents],
            valueTexts: [s.hasIncome ? formatMoney(s.incomeCents) : 'not set', formatMoney(s.spentCents)],
          }))}
          emptyText="Add income or expenses to see your months side by side."
        />
      </Card>
    </>
  );
}
