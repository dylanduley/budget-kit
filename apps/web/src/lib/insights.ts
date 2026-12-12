import {
  type BudgetState,
  type Expense,
  categoryLabel,
  datesInMonth,
  expensesForMonth,
  getCategorySummaries,
  isDateInMonth,
} from '@/lib/budget';
import { type BudgetBook, copySourceFor } from '@/lib/months';

/** Includes today. null when today is outside the month. */
export function daysLeftInMonth(month: string, today: string): number | null {
  if (!isDateInMonth(today, month)) return null;
  const day = parseInt(today.slice(8, 10), 10);
  return datesInMonth(month).length - day + 1;
}

// Rounded down so the daily figure never adds up to more than what is left.
export function dailyAllowanceCents(leftCents: number, days: number): number {
  if (days <= 0 || leftCents <= 0) return 0;
  return Math.floor(leftCents / days);
}

export type AvailableTone = 'positive' | 'zero' | 'warning' | 'negative';

export function availableTone(plannedCents: number, spentCents: number): AvailableTone {
  const available = plannedCents - spentCents;
  if (available < 0) return 'negative';
  if (available === 0) return 'zero';
  // Under a tenth of the plan left counts as nearly spent.
  return plannedCents > 0 && available * 10 < plannedCents ? 'warning' : 'positive';
}

/** Spending by category id in the latest stored month before `month`. */
export function lastMonthSpending(book: BudgetBook, month: string): { month: string; byCategory: Map<string, number> } | null {
  const source = copySourceFor(book, month);
  if (source === undefined) return null;
  const byCategory = new Map<string, number>();
  for (const summary of getCategorySummaries(source)) byCategory.set(summary.category.id, summary.spentCents);
  return { month: source.month, byCategory };
}

// CSV amounts have no currency sign or thousands separators: 150000 → "1500.00".
export function plainAmount(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const digits = String(Math.abs(cents)).padStart(3, '0');
  return `${sign}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

function csvCell(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function expensesCsv(state: BudgetState, expenses: readonly Expense[] = expensesForMonth(state)): string {
  const rows = [['Date', 'Category', 'Note', 'Amount']];
  for (const expense of expenses) {
    rows.push([expense.date, categoryLabel(state, expense.categoryId), expense.note, plainAmount(expense.amountCents)]);
  }
  return `${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

export function categoryColorIndex(state: BudgetState, categoryId: string): number | null {
  const index = state.categories.findIndex((category) => category.id === categoryId);
  return index === -1 ? null : index;
}
