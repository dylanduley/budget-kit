import { render, screen } from '@testing-library/react';

import { SummaryBanner } from './SummaryBanner';

describe('SummaryBanner', () => {
  it('is a region named by its label and shows the value and description', () => {
    render(<SummaryBanner label="Ready to assign" value="$10.00" description="Assign it." tone="positive" />);
    const region = screen.getByRole('region', { name: 'Ready to assign' });
    expect(region).toHaveAttribute('data-tone', 'positive');
    expect(region).toHaveTextContent('$10.00');
    expect(region).toHaveTextContent('Assign it.');
  });
});
