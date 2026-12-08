'use client';

import { type ReactElement, useEffect, useId, useRef, useState } from 'react';

import { Button, Dialog, Icon, StatusMessage } from '@budget-kit/ui';

import { type NewExpense, categoryLabel, getTotals } from '@/lib/budget';
import { formatDate, formatMoney } from '@/lib/format';
import { useBudget } from '@/state/BudgetProvider';

import { ExpenseDialogForm } from './ExpenseDialogForm';

export function AddExpense(): ReactElement | null {
  const budget = useBudget();
  const [open, setOpen] = useState(false);
  const [announcement, setAnnouncement] = useState({ message: '', key: 0 });
  const amountRef = useRef<HTMLInputElement | null>(null);
  const pendingAnnouncement = useRef<NewExpense | null>(null);
  const formId = useId();
  const readyState = budget.status === 'ready' ? budget.state : null;

  useEffect(() => {
    const expense = pendingAnnouncement.current;
    if (expense === null || open || readyState === null) return;
    pendingAnnouncement.current = null;
    const left = getTotals(readyState);
    const message =
      `Expense added: ${formatMoney(expense.amountCents)} for ${categoryLabel(readyState, expense.categoryId)} on ${formatDate(expense.date)}.` +
      (left.hasIncome ? ` Left to spend: ${formatMoney(left.leftToSpendCents)}.` : '');
    // Announce after focus has moved and the dialog has gone.
    setAnnouncement((current) => ({ message, key: current.key + 1 }));
  }, [open, readyState]);

  if (budget.status !== 'ready') return null;
  const { state, today, actions } = budget;

  if (state.categories.length === 0) return null;

  const close = (): void => setOpen(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icon name="plus" size={18} />
        Add expense
      </Button>
      <StatusMessage visuallyHidden message={announcement.message} announceKey={announcement.key} />
      {open ? (
        <Dialog
          open
          onClose={close}
          title="Add expense"
          initialFocusRef={amountRef}
          actions={
            <>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" form={formId}>
                Save expense
              </Button>
            </>
          }
        >
          <ExpenseDialogForm
            formId={formId}
            state={state}
            today={today}
            actions={actions}
            amountRef={amountRef}
            onSaved={(expense) => {
              pendingAnnouncement.current = expense;
              setOpen(false);
            }}
          />
        </Dialog>
      ) : null}
    </>
  );
}
