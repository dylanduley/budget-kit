'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';

import { Card, Icon, LinkButton } from '@budget-kit/ui';

import { expensesForMonth } from '@/lib/budget';
import { useBudget } from '@/state/BudgetProvider';

const WELCOME =
  'Welcome. Start on the Plan page: enter your monthly income and add the categories you spend on.';

interface Step {
  title: string;
  hint: string;
  done: boolean;
  href?: string;
  linkLabel?: string;
}

export function GettingStarted(): ReactElement | null {
  const budget = useBudget();
  if (budget.status !== 'ready') return null;
  const { state, book } = budget;

  const steps: Step[] = [
    {
      title: 'Add your monthly income',
      hint: 'What you expect to earn this month.',
      done: state.incomeCents > 0,
      href: '/plan',
      linkLabel: 'Add income',
    },
    {
      title: 'Add the categories you spend on',
      hint: 'Pick from suggestions like Rent and Groceries, or add your own.',
      done: state.categories.length > 0,
      href: '/plan',
      linkLabel: 'Add categories',
    },
    {
      title: 'Record your first expense',
      hint: 'Use Add expense each time you spend money.',
      done: expensesForMonth(state).length > 0,
    },
  ];

  const finished = steps.every((step) => step.done);
  if (finished || book.months.length > 1) return null;
  const next = steps.find((step) => !step.done);
  const doneCount = steps.filter((step) => step.done).length;

  return (
    <Card
      title="Getting started"
      description={book.months.length === 0 ? WELCOME : `${doneCount} of ${steps.length} done.`}
      action={
        next?.href !== undefined ? (
          <LinkButton href={next.href} linkComponent={Link}>
            {next.linkLabel}
            <Icon name="arrow-right" size={18} />
          </LinkButton>
        ) : undefined
      }
    >
      <ol className="m-0 flex list-none flex-col gap-4 p-0">
        {steps.map((step) => (
          <li key={step.title} className="flex items-start gap-3">
            <Icon name={step.done ? 'check-circle' : 'circle'} size={24} tone={step.done ? 'success' : 'muted'} />
            <div className="flex flex-col gap-1">
              <p className="font-semibold text-text">{step.title}</p>
              <p className="text-sm text-text-muted">{step.done ? 'Done' : step.hint}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
