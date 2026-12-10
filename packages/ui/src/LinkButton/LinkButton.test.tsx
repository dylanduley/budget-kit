import { render, screen } from '@testing-library/react';

import { LinkButton } from './LinkButton';

describe('LinkButton', () => {
  it('is a link with the button styling attributes', () => {
    render(
      <LinkButton href="/plan" variant="secondary">
        Go to Plan
      </LinkButton>,
    );
    const link = screen.getByRole('link', { name: 'Go to Plan' });
    expect(link).toHaveAttribute('href', '/plan');
    expect(link).toHaveAttribute('data-variant', 'secondary');
    expect(link).toHaveAttribute('data-size', 'md');
  });

  it('renders through a custom link component', () => {
    function Custom({ children, ...props }: { href: string; className: string; children: React.ReactNode }) {
      return (
        <a {...props} data-custom="yes">
          {children}
        </a>
      );
    }
    render(
      <LinkButton href="/x" linkComponent={Custom}>
        Go
      </LinkButton>,
    );
    expect(screen.getByRole('link', { name: 'Go' })).toHaveAttribute('data-custom', 'yes');
  });
});
