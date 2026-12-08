import { render, screen } from '@testing-library/react';

import { DonutChart } from './DonutChart';

describe('DonutChart', () => {
  it('lists every non-zero segment with its value and share', () => {
    render(
      <DonutChart
        label="Spending"
        segments={[
          { id: 'a', label: 'Rent', value: 300, valueText: '$3.00' },
          { id: 'b', label: 'Food', value: 100, valueText: '$1.00' },
          { id: 'c', label: 'Nothing', value: 0, valueText: '$0.00' },
        ]}
      />,
    );
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Rent$3.00 · 75%');
    expect(items[1]).toHaveTextContent('Food$1.00 · 25%');
  });

  it('shows the empty text when there is nothing to chart', () => {
    render(<DonutChart label="Spending" segments={[]} emptyText="No spending yet." />);
    expect(screen.getByText('No spending yet.')).toBeInTheDocument();
  });
});
