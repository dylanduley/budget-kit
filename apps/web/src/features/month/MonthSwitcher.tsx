'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';

import { Button, Icon } from '@budget-kit/ui';

import { formatMonth } from '@/lib/budget';
import { adjacentMonth } from '@/lib/months';
import { useBudget } from '@/state/BudgetProvider';

export function MonthSwitcher(): ReactElement | null {
  const budget = useBudget();
  const pathname = usePathname();
  const previousRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const pressed = useRef<'previous' | 'next' | null>(null);
  const viewedMonth = budget.status === 'ready' ? budget.viewedMonth : null;

  // A natively disabled button drops focus to body, so hand it to the other button.
  useEffect(() => {
    const was = pressed.current;
    pressed.current = null;
    if (was === null) return;
    const mine = was === 'previous' ? previousRef.current : nextRef.current;
    const other = was === 'previous' ? nextRef.current : previousRef.current;
    if (mine?.disabled && other && !other.disabled) other.focus();
  }, [viewedMonth]);

  if (budget.status !== 'ready' || pathname === '/history') return null;

  const { months, currentMonth, viewMonth } = budget;
  const previous = adjacentMonth(months, budget.viewedMonth, -1);
  const next = adjacentMonth(months, budget.viewedMonth, 1);

  // Label first, so the buttons stay put when the month name changes length.
  return (
    <div className="flex items-center gap-3">
      <p className="font-semibold text-text" aria-live="polite">
        {formatMonth(budget.viewedMonth)}
      </p>
      <div className="flex gap-1">
        <Button
          ref={previousRef}
          variant="secondary"
          size="sm"
          aria-label="Previous month"
          disabled={previous === null}
          onClick={() => {
            if (previous === null) return;
            pressed.current = 'previous';
            viewMonth(previous);
          }}
        >
          <Icon name="chevron-left" size={16} />
        </Button>
        <Button
          ref={nextRef}
          variant="secondary"
          size="sm"
          aria-label="Next month"
          disabled={next === null}
          onClick={() => {
            if (next === null) return;
            pressed.current = 'next';
            viewMonth(next);
          }}
        >
          <Icon name="chevron-right" size={16} />
        </Button>
      </div>
      {budget.viewedMonth !== currentMonth ? (
        <Button variant="ghost" size="sm" onClick={() => viewMonth(currentMonth)}>
          This month
        </Button>
      ) : null}
    </div>
  );
}

export function MonthNotes(): ReactElement | null {
  const budget = useBudget();
  if (budget.status !== 'ready') return null;
  const { currentMonth, isViewedMonthStored, copiedFromMonth } = budget;
  const past = budget.viewedMonth < currentMonth;
  const copied = !isViewedMonthStored && copiedFromMonth !== null;
  if (!past && !copied) return null;
  return (
    <div className="flex flex-col gap-1">
      {past ? (
        <p className="text-sm text-text-muted">
          You&apos;re looking at a past month. Changes are saved to {formatMonth(budget.viewedMonth)}.
        </p>
      ) : null}
      {copied ? (
        <p className="text-sm text-text-muted">
          New month. Your income and categories were copied from {formatMonth(copiedFromMonth)}. Change them on
          the Plan page.
        </p>
      ) : null}
    </div>
  );
}
