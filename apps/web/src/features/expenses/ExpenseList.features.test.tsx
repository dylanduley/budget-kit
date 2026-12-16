import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { expectNoAxeViolations } from '@/test/axe';
import { SCENARIO } from '@/test/fixtures';
import { renderApp } from '@/test/renderApp';
import { renderWithBudget } from '@/test/renderWithBudget';

import { ExpenseList } from './ExpenseList';

const EDIT_EG = 'Edit $82.47 Groceries expense from Nov 3, 2026';

function bodyRows(): HTMLElement[] {
  return within(screen.getByRole('table')).getAllByRole('row').slice(1);
}

describe('ExpenseList: search and category filter', () => {
  it('search matches notes and category names, case-insensitively, and shows a count and total', async () => {
    const view = renderWithBudget(<ExpenseList />, { state: SCENARIO });
    await screen.findByRole('table');
    expect(screen.getByText('3 expenses · $1,694.82')).toBeInTheDocument();
    await view.user.type(screen.getByRole('textbox', { name: 'Search' }), 'BIRTHDAY');
    expect(bodyRows()).toHaveLength(1);
    expect(bodyRows()[0]).toHaveTextContent('Birthday dinner');
    expect(screen.getByText('Showing 1 of 3 expenses · $112.35')).toBeInTheDocument();
    await view.user.clear(screen.getByRole('textbox', { name: 'Search' }));
    await view.user.type(screen.getByRole('textbox', { name: 'Search' }), 'groc');
    expect(bodyRows()).toHaveLength(1);
    expect(bodyRows()[0]).toHaveTextContent('Groceries');
  });

  it('the category filter narrows rows; no match shows the search empty line', async () => {
    const view = renderWithBudget(<ExpenseList />, { state: SCENARIO });
    await screen.findByRole('table');
    await view.user.selectOptions(screen.getByRole('combobox', { name: 'Category' }), 'suggested-rent');
    expect(bodyRows()).toHaveLength(1);
    expect(bodyRows()[0]).toHaveTextContent('November rent');
    await view.user.type(screen.getByRole('textbox', { name: 'Search' }), 'dinner');
    expect(screen.getByText('No expenses match your search.')).toBeInTheDocument();
    expect(view.readStored()?.expenses).toHaveLength(3);
  });

  it('hides the tools and the export when the month has no expenses', async () => {
    renderWithBudget(<ExpenseList />, { state: { ...SCENARIO, expenses: [] } });
    await screen.findByRole('table');
    expect(screen.queryByRole('textbox', { name: 'Search' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Export CSV' })).not.toBeInTheDocument();
    expect(screen.getByText('No expenses in November 2026.')).toBeInTheDocument();
  });
});

describe('ExpenseList: edit', () => {
  it('Edit opens a prefilled dialog; saving updates the row and storage, keeps the id and announces it', async () => {
    const view = renderWithBudget(<ExpenseList />, { state: SCENARIO });
    await screen.findByRole('table');
    await view.user.click(screen.getByRole('button', { name: EDIT_EG }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit expense' });
    const amount = within(dialog).getByRole('textbox', { name: 'Amount (USD)' });
    expect(amount).toHaveValue('82.47');
    expect(within(dialog).getByRole('combobox', { name: 'Category' })).toHaveValue('suggested-groceries');
    expect(amount).toHaveFocus();
    await view.user.clear(amount);
    await view.user.type(amount, '90.10');
    await view.user.type(within(dialog).getByRole('textbox', { name: 'Note' }), 'Market');
    await view.user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const stored = view.readStored()?.expenses.find((e) => e.id === 'e2');
    expect(stored).toEqual({ id: 'e2', categoryId: 'suggested-groceries', amountCents: 9010, note: 'Market', date: '2026-11-03' });
    expect(screen.getByText(/Expense updated: \$90\.10 for Groceries on Nov 3, 2026\. Left to spend: \$1,497\.55\./)).toBeInTheDocument();
  });

  it('Cancel and Esc change nothing', async () => {
    const view = renderWithBudget(<ExpenseList />, { state: SCENARIO });
    await screen.findByRole('table');
    await view.user.click(screen.getByRole('button', { name: EDIT_EG }));
    await view.user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    await view.user.click(screen.getByRole('button', { name: EDIT_EG }));
    await screen.findByRole('dialog');
    await view.user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(view.readStored()).toEqual(SCENARIO);
  });

  it('an invalid amount keeps the dialog open with an error', async () => {
    const view = renderWithBudget(<ExpenseList />, { state: SCENARIO });
    await screen.findByRole('table');
    await view.user.click(screen.getByRole('button', { name: EDIT_EG }));
    const dialog = await screen.findByRole('dialog');
    await view.user.clear(within(dialog).getByRole('textbox', { name: 'Amount (USD)' }));
    await view.user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(within(dialog).getByText('Enter an amount like 12.50')).toBeInTheDocument();
    expect(view.readStored()).toEqual(SCENARIO);
  });

  it('the Spending page with tools and an open edit dialog has no axe violations', async () => {
    const view = renderApp({ state: SCENARIO, path: '/spending' });
    await expectNoAxeViolations();
    await view.user.click(screen.getByRole('button', { name: EDIT_EG }));
    await screen.findByRole('dialog');
    await expectNoAxeViolations();
  });
});

describe('Add expense: one category', () => {
  it('preselects the only category, but not when there are several', async () => {
    const only = { ...SCENARIO, categories: SCENARIO.categories.slice(0, 1), expenses: [] };
    const view = renderApp({ state: only, path: '/spending' });
    await view.user.click(screen.getByRole('button', { name: 'Add expense' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add expense' });
    expect(within(dialog).getByRole('combobox', { name: 'Category' })).toHaveValue('suggested-rent');
    view.unmount();

    const many = renderApp({ state: SCENARIO, path: '/spending' });
    await many.user.click(screen.getByRole('button', { name: 'Add expense' }));
    const second = await screen.findByRole('dialog', { name: 'Add expense' });
    expect(within(second).getByRole('combobox', { name: 'Category' })).toHaveValue('');
  });
});
