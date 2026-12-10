'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';
import {
  Badge,
  Card,
  DonutChart,
  EmptyState,
  Icon,
  LinkButton,
  MoneyPill,
  ProgressBar,
  Stat,
  SwatchDot,
  type DonutSegment,
} from '@budget-kit/ui';

import { categoryLabel, expensesForMonth, formatMonth, getCategorySummaries, getTotals } from '@/lib/budget';
import { formatDate, formatMoney } from '@/lib/format';
import { availableTone, categoryColorIndex, dailyAllowanceCents, daysLeftInMonth } from '@/lib/insights';
import { ReadyToAssign } from '@/features/plan/ReadyToAssign';

import { GettingStarted } from './GettingStarted';
import { useBudget } from '@/state/BudgetProvider';

const INCOME_PROMPT = 'Enter your monthly income on the Plan page';
const RECENT_COUNT = 5;

export function Dashboard(): ReactElement | null {
  const budget = useBudget();
  if (budget.status !== 'ready') return null;

  const { state, today } = budget;
  const totals = getTotals(state);
  const summaries = getCategorySummaries(state);
  const recent = expensesForMonth(state).slice(0, RECENT_COUNT);
  const { leftToSpendCents } = totals;
  const daysLeft = daysLeftInMonth(state.month, today);
  // Before the first category there is nothing to chart or list; the checklist says what to do.
  const nothingYet = state.categories.length === 0 && totals.spentCents === 0;

  let leftChange: string | undefined;
  if (leftToSpendCents < 0) leftChange = `Spent ${formatMoney(-leftToSpendCents)} more than your income`;
  else if (daysLeft !== null && leftToSpendCents > 0) {
    leftChange = `About ${formatMoney(dailyAllowanceCents(leftToSpendCents, daysLeft))} a day for ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`;
  }

  const segments: DonutSegment[] = summaries.map((summary, index) => ({
    id: summary.category.id,
    label: categoryLabel(state, summary.category.id),
    value: summary.spentCents,
    valueText: formatMoney(summary.spentCents),
    colorIndex: index,
  }));
  if (totals.removedCategoriesSpentCents > 0) {
    segments.push({
      id: 'removed',
      label: 'Removed categories',
      value: totals.removedCategoriesSpentCents,
      valueText: formatMoney(totals.removedCategoriesSpentCents),
      colorIndex: null,
    });
  }

  return (
    <>
      <ReadyToAssign
        totals={totals}
        action={
          // On a first run the Getting started checklist carries the Add income link instead.
          (totals.hasIncome && totals.unplannedCents === 0) || (!totals.hasIncome && budget.book.months.length <= 1) ? undefined : (
            <LinkButton href="/plan" variant="secondary" linkComponent={Link}>
              {totals.hasIncome ? 'Assign money' : 'Add income'}
              <Icon name="arrow-right" size={18} />
            </LinkButton>
          )
        }
      />
      <GettingStarted />
      <Card title="Summary" description={`Where ${formatMonth(state.month)} stands.`}>
        <ul className="m-0 grid list-none grid-cols-2 gap-6 p-0 lg:grid-cols-4">
          <li>
            <Stat icon="wallet" label="Income" value={formatMoney(totals.incomeCents)} />
          </li>
          <li>
            <Stat icon="plan" label="Planned" value={formatMoney(totals.plannedCents)} />
          </li>
          <li>
            <Stat icon="spending" label="Spent" value={formatMoney(totals.spentCents)} />
          </li>
          <li>
            {totals.hasIncome ? (
              <Stat
                icon="calendar"
                label="Left to spend"
                value={formatMoney(leftToSpendCents)}
                tone={leftToSpendCents < 0 ? 'bad' : 'neutral'}
                change={leftChange}
              />
            ) : (
              <Stat icon="calendar" label="Left to spend" value="Not set" change={INCOME_PROMPT} />
            )}
          </li>
        </ul>
      </Card>
      {nothingYet ? null : (
        <>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card title="Where your money went" description="Spending by category this month.">
            <DonutChart
              label="Spending by category"
              segments={segments}
              centerValue={formatMoney(totals.spentCents)}
              centerLabel="spent"
              emptyText="No spending yet this month."
            />
          </Card>
          <Card title="Spending by category" description="What's left in each category.">
            {summaries.length === 0 ? (
              <EmptyState
                icon="plan"
                title="Nothing to track yet"
                description="No categories yet. Add them on the Plan page."
                action={
                  <LinkButton href="/plan" variant="secondary" linkComponent={Link}>
                    Go to Plan
                  </LinkButton>
                }
              />
            ) : (
              // eslint-disable-next-line jsx-a11y/no-redundant-roles
              <ul role="list" className="m-0 flex list-none flex-col gap-5 p-0">
                {summaries.map((summary) => {
                  const label = categoryLabel(state, summary.category.id);
                  return (
                    <li key={summary.category.id} className="flex flex-col gap-2">
                      {summary.hasPlan ? (
                        <>
                          <ProgressBar
                            label={label}
                            value={summary.spentCents}
                            max={summary.category.plannedCents}
                            formatValue={formatMoney}
                          />
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm text-text-muted">{summary.isOverBudget ? 'Over budget' : 'Available'}</p>
                            <MoneyPill tone={availableTone(summary.category.plannedCents, summary.spentCents)}>
                              {formatMoney(summary.remainingCents)}
                            </MoneyPill>
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex flex-col gap-1">
                            <p>{label}</p>
                            <p className="text-sm text-text-muted">Spent {formatMoney(summary.spentCents)}</p>
                          </div>
                          <Badge variant="neutral">No plan set</Badge>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {totals.removedCategoriesSpentCents > 0 ? (
              <p className="text-sm text-text-muted">
                The Spent total includes {formatMoney(totals.removedCategoriesSpentCents)} from removed
                categories, which are not listed above.
              </p>
            ) : null}
          </Card>
        </div>
        <Card
          title="Recent expenses"
          action={
            recent.length > 0 ? (
              <LinkButton href="/spending" variant="ghost" linkComponent={Link}>
                See all
                <Icon name="arrow-right" size={18} />
              </LinkButton>
            ) : undefined
          }
        >
          {recent.length === 0 ? (
            <EmptyState
              icon="spending"
              title="No expenses yet"
              description={
                state.categories.length === 0
                  ? 'Add a category on the Plan page, then record what you spend.'
                  : 'Use Add expense to record what you spend.'
              }
            />
          ) : (
            // eslint-disable-next-line jsx-a11y/no-redundant-roles
            <ul role="list" className="m-0 flex list-none flex-col gap-4 p-0">
              {recent.map((expense) => (
                <li key={expense.id} className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <SwatchDot colorIndex={categoryColorIndex(state, expense.categoryId)} />
                    <div className="flex flex-col">
                      <p className="font-semibold text-text">
                        {expense.note === '' ? categoryLabel(state, expense.categoryId) : expense.note}
                      </p>
                      <p className="text-sm text-text-muted">
                        {expense.note === ''
                          ? formatDate(expense.date)
                          : `${categoryLabel(state, expense.categoryId)} · ${formatDate(expense.date)}`}
                      </p>
                    </div>
                  </div>
                  <p className="font-semibold text-text">{formatMoney(expense.amountCents)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
        </>
      )}
    </>
  );
}
