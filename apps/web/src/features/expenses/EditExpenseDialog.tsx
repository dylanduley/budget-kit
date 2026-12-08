'use client';

import { type ReactElement, useId, useRef } from 'react';

import { Button, Dialog } from '@budget-kit/ui';

import type { BudgetState, Expense, NewExpense } from '@/lib/budget';
import type { BudgetActions } from '@/state/BudgetProvider';

import { ExpenseDialogForm } from './ExpenseDialogForm';

export interface EditExpenseDialogProps {
  expense: Expense;
  state: BudgetState;
  today: string;
  actions: BudgetActions;
  onClose: () => void;
  onSaved: (expense: NewExpense) => void;
}

export function EditExpenseDialog({ expense, state, today, actions, onClose, onSaved }: EditExpenseDialogProps): ReactElement {
  const formId = useId();
  const amountRef = useRef<HTMLInputElement | null>(null);
  return (
    <Dialog
      open
      onClose={onClose}
      title="Edit expense"
      initialFocusRef={amountRef}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            Save changes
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
        editing={expense}
        onSaved={onSaved}
      />
    </Dialog>
  );
}
