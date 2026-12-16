'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import {
  Button,
  Card,
  DownloadButton,
  Icon,
  Select,
  StatusMessage,
  SwatchDot,
  Table,
  TextField,
  type TableColumn,
} from '@budget-kit/ui';

import { type Expense, categoryLabel, expensesForMonth, formatMonth, getTotals, sumCents } from '@/lib/budget';
import { formatDate, formatMoney } from '@/lib/format';
import { categoryColorIndex, expensesCsv } from '@/lib/insights';
import { TOTAL_TOO_LARGE_MESSAGE, useBudget } from '@/state/BudgetProvider';

import { EditExpenseDialog } from './EditExpenseDialog';

const GENERIC_ERROR = 'Something went wrong. Your budget was not changed.';
const ALL_CATEGORIES = '';

// An expense id to focus, or 'empty' for the empty-state paragraph.
type FocusTarget = string | 'empty';

export function ExpenseList(): ReactElement | null {
  const budget = useBudget();
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const emptyRef = useRef<HTMLParagraphElement>(null);
  const pendingFocus = useRef<FocusTarget | null>(null);
  const pendingMessage = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState({ message: '', key: 0 });
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(ALL_CATEGORIES);
  const [editingId, setEditingId] = useState<string | null>(null);
  const expenses = budget.status === 'ready' ? budget.state.expenses : null;
  const readyState = budget.status === 'ready' ? budget.state : null;

  useEffect(() => {
    const target = pendingFocus.current;
    if (target === null) return;
    pendingFocus.current = null;
    if (target === 'empty') emptyRef.current?.focus();
    else buttonRefs.current.get(target)?.focus();
  }, [expenses]);

  useEffect(() => {
    const changed = pendingMessage.current;
    if (changed === null || readyState === null || editingId !== null) return;
    pendingMessage.current = null;
    const totals = getTotals(readyState);
    const message = changed + (totals.hasIncome ? ` Left to spend: ${formatMoney(totals.leftToSpendCents)}.` : '');
    // Announce after focus has moved and the dialog has gone.
    setAnnouncement((current) => ({ message, key: current.key + 1 }));
  }, [readyState, editingId]);

  if (budget.status !== 'ready') return null;
  const { state, actions, today } = budget;
  const all = expensesForMonth(state);
  const wanted = query.trim().toLowerCase();
  const filterIsKnown = categoryFilter === ALL_CATEGORIES || state.categories.some((c) => c.id === categoryFilter);
  const activeFilter = filterIsKnown ? categoryFilter : ALL_CATEGORIES;
  const rows = all.filter(
    (e) =>
      (activeFilter === ALL_CATEGORIES || e.categoryId === activeFilter) &&
      (wanted === '' ||
        e.note.toLowerCase().includes(wanted) ||
        categoryLabel(state, e.categoryId).toLowerCase().includes(wanted)),
  );
  const filtered = rows.length !== all.length;
  const shownTotal = sumCents(rows.map((e) => e.amountCents));
  const editing = editingId === null ? undefined : state.expenses.find((e) => e.id === editingId);

  function describe(e: Pick<Expense, 'amountCents' | 'categoryId' | 'date'>): string {
    return `${formatMoney(e.amountCents)} for ${categoryLabel(state, e.categoryId)} on ${formatDate(e.date)}`;
  }

  function handleDelete(id: string): void {
    const index = rows.findIndex((row) => row.id === id);
    const next = rows[index + 1] ?? rows[index - 1];
    const gone = rows[index];
    try {
      actions.deleteExpense(id);
      if (gone !== undefined) pendingMessage.current = `Expense deleted: ${describe(gone)}.`;
      pendingFocus.current = next === undefined ? 'empty' : next.id;
      setError(null);
    } catch (caught) {
      pendingFocus.current = null;
      pendingMessage.current = null;
      setError(
        caught instanceof RangeError && caught.message === TOTAL_TOO_LARGE_MESSAGE
          ? TOTAL_TOO_LARGE_MESSAGE
          : GENERIC_ERROR,
      );
    }
  }

  const columns: TableColumn<Expense>[] = [
    { key: 'date', header: 'Date', rowHeader: true, cell: (e) => formatDate(e.date) },
    {
      key: 'category',
      header: 'Category',
      cell: (e) => (
        <span className="inline-flex items-center gap-2">
          <SwatchDot colorIndex={categoryColorIndex(state, e.categoryId)} />
          {categoryLabel(state, e.categoryId)}
        </span>
      ),
    },
    // Amount comes before Note so it stays visible when the table scrolls sideways on a phone.
    { key: 'amount', header: 'Amount', numeric: true, cell: (e) => formatMoney(e.amountCents) },
    { key: 'note', header: 'Note', cell: (e) => e.note },
    {
      key: 'actions',
      header: 'Actions',
      cell: (e) => (
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            aria-label={`Edit ${formatMoney(e.amountCents)} ${categoryLabel(state, e.categoryId)} expense from ${formatDate(e.date)}`}
            onClick={() => setEditingId(e.id)}
          >
            <Icon name="edit" size={16} />
            Edit
          </Button>
          <Button
            variant="secondary"
            size="sm"
            aria-label={`Delete ${formatMoney(e.amountCents)} ${categoryLabel(state, e.categoryId)} expense from ${formatDate(e.date)}`}
            ref={(node) => {
              if (node) buttonRefs.current.set(e.id, node);
              else buttonRefs.current.delete(e.id);
            }}
            onClick={() => handleDelete(e.id)}
          >
            <Icon name="trash" size={16} />
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Card
      title={`Expenses in ${formatMonth(state.month)}`}
      action={
        all.length > 0 ? (
          <DownloadButton
            variant="secondary"
            filename={`expenses-${state.month}.csv`}
            mimeType="text/csv"
            getContent={() => expensesCsv(state, rows)}
          >
            <Icon name="download" size={18} />
            Export CSV
          </DownloadButton>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4">
        {all.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              label="Search"
              type="text"
              placeholder="Note or category"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <Select
              label="Category"
              value={activeFilter}
              options={[
                { value: ALL_CATEGORIES, label: 'All categories' },
                ...state.categories.map((c) => ({ value: c.id, label: categoryLabel(state, c.id) })),
              ]}
              onChange={(event) => setCategoryFilter(event.target.value)}
            />
          </div>
        ) : null}
        {all.length > 0 ? (
          <p className="text-sm text-text-muted">
            {filtered ? `Showing ${rows.length} of ${all.length} expenses` : `${all.length} ${all.length === 1 ? 'expense' : 'expenses'}`}
            {' · '}
            {formatMoney(shownTotal)}
          </p>
        ) : null}
        <Table
          caption={`Expense table for ${formatMonth(state.month)}`}
          captionHidden
          columns={columns}
          rows={rows}
          getRowKey={(e) => e.id}
          emptyState={
            <p ref={emptyRef} tabIndex={-1}>
              {filtered || all.length > 0
                ? 'No expenses match your search.'
                : `No expenses in ${formatMonth(state.month)}.`}
            </p>
          }
        />
        {state.categories.length === 0 ? (
          <p className="text-sm text-text-muted">Add a category on the Plan page before adding expenses.</p>
        ) : null}
        {error !== null ? (
          <p role="alert" data-part="action-error">
            {error}
          </p>
        ) : null}
      </div>
      <StatusMessage visuallyHidden message={announcement.message} announceKey={announcement.key} />
      {editing !== undefined ? (
        <EditExpenseDialog
          expense={editing}
          state={state}
          today={today}
          actions={actions}
          onClose={() => setEditingId(null)}
          onSaved={(expense) => {
            pendingMessage.current = `Expense updated: ${describe(expense)}.`;
            setEditingId(null);
          }}
        />
      ) : null}
    </Card>
  );
}
