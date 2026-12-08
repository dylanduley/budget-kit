import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BOOK, OCTOBER } from '@/test/fixtures';
import { renderApp } from '@/test/renderApp';

describe('Plan: use last month spending', () => {
  it('sets each planned amount to what the category spent in the latest earlier month and announces it', async () => {
    const view = renderApp({ book: BOOK, path: '/plan' });
    const button = screen.getByRole('button', { name: 'Use October 2026 spending' });
    await view.user.click(button);
    const november = view.readStoredBook()?.months.find((m) => m.month === '2026-11');
    expect(november?.categories.map((c) => [c.id, c.plannedCents])).toEqual([
      ['suggested-rent', 150000],
      ['suggested-groceries', 199482],
      ['suggested-transport', 0],
      ['suggested-utilities', 0],
      ['suggested-eating-out', 0],
    ]);
    // October itself is untouched.
    expect(view.readStoredBook()?.months.find((m) => m.month === '2026-10')).toEqual(OCTOBER);
    expect(screen.getByRole('textbox', { name: 'Category 2 planned (USD)' })).toHaveValue('1,994.82');
    expect(
      screen.getByText('Planned amounts set to what you spent in October 2026 for 4 categories.'),
    ).toBeInTheDocument();
  });

  it('is not offered for the first month you have used', () => {
    renderApp({ book: { months: [OCTOBER] }, today: '2026-10-14', path: '/plan' });
    expect(screen.queryByRole('button', { name: /spending$/ })).not.toBeInTheDocument();
  });

  it('shows Spent and the Available amount on every category row', () => {
    renderApp({ book: BOOK, path: '/plan' });
    const region = screen.getByRole('region', { name: 'Categories' });
    const rows = region.querySelectorAll('li');
    expect(rows[1]).toHaveTextContent('Spent $82.47');
    expect(rows[1]).toHaveTextContent('Available $317.53');
    expect(rows[4]).toHaveTextContent('Overspent -$12.35');
  });
});
