import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BOOK } from '@/test/fixtures';
import { renderApp } from '@/test/renderApp';

describe('History insights', () => {
  it('shows months tracked, the average spent and the income left over across months', () => {
    renderApp({ book: BOOK, path: '/history' });
    expect(screen.getByText('Months tracked').parentElement).toHaveTextContent('2');
    // (3,494.82 + 1,694.82) / 2, rounded down.
    expect(screen.getByText('Average spent a month').parentElement).toHaveTextContent('$2,594.82');
    // -494.82 + 1,505.18
    expect(screen.getByText('Income left over, all months').parentElement).toHaveTextContent('$1,010.36');
  });

  it('reads every month of the chart, oldest first, for screen readers', () => {
    renderApp({ book: BOOK, path: '/history' });
    const chart = screen.getByRole('region', { name: 'Income and spending' });
    expect(within(chart).getByText("Oct '26: Income $3,000.00, Spent $3,494.82")).toBeInTheDocument();
    expect(within(chart).getByText("Nov '26: Income $3,200.00, Spent $1,694.82")).toBeInTheDocument();
  });

  it('offers a JSON backup only when there is something to back up', () => {
    const view = renderApp({ book: BOOK, path: '/history' });
    expect(screen.getByRole('button', { name: 'Download backup' })).toBeEnabled();
    view.unmount();
    renderApp({ path: '/history' });
    expect(screen.getByRole('button', { name: 'Download backup' })).toBeDisabled();
  });
});
