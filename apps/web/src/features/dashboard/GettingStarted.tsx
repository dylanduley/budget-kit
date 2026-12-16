'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';

import { Card, Icon, LinkButton, Steps } from '@budget-kit/ui';

import { expensesForMonth } from '@/lib/budget';
import { useBudget } from '@/state/BudgetProvider';

const WELCOME =
  'Welcome. Start on the Plan page: enter your monthly income and add the categories you spend on.';

interface Step {
  title: string;
  description: string;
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
      description: 'What you expect to earn this month.',
      done: state.incomeCents > 0,
      href: '/plan',
      linkLabel: 'Add income',
    },
    {
      title: 'Add the categories you spend on',
      description: 'Pick from suggestions like Rent and Groceries, or add your own.',
      done: state.categories.length > 0,
      href: '/plan',
      linkLabel: 'Add categories',
    },
    {
      title: 'Record your first expense',
      description: 'Use Add expense each time you spend money.',
      done: expensesForMonth(state).length > 0,
    },
  ];

  if (book.months.length > 1 || steps.every((step) => step.done)) return null;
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
      <Steps
        steps={steps.map((step) => ({
          title: step.title,
          description: step.description,
          status: step.done ? 'done' : step === next ? 'current' : 'upcoming',
        }))}
      />
    </Card>
  );
}
