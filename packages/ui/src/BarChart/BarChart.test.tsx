import { render, screen } from '@testing-library/react';

import { BarChart } from './BarChart';

describe('BarChart', () => {
  it('reads every value in the hidden list', () => {
    render(
      <BarChart
        label="By month"
        series={[{ name: 'Income', colorIndex: 1 }, { name: 'Spent', colorIndex: 0 }]}
        groups={[{ id: 'n', label: 'Nov', values: [3, 1], valueTexts: ['$3', '$1'] }]}
      />,
    );
    expect(screen.getByText('Nov: Income $3, Spent $1')).toBeInTheDocument();
  });
});
