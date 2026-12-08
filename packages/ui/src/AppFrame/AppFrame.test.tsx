import { render, screen } from '@testing-library/react';

import { AppFrame } from './AppFrame';

describe('AppFrame', () => {
  it('renders a banner and a main landmark with their content', () => {
    render(
      <AppFrame brand="Budget Kit" action={<p>Action</p>} sidebar={<p>Brand</p>} mainProps={{ 'aria-busy': true }}>
        <p>Page</p>
      </AppFrame>,
    );
    expect(screen.getByRole('banner')).toHaveTextContent('Budget KitActionBrand');
    const main = screen.getByRole('main');
    expect(main).toHaveTextContent('Page');
    expect(main).toHaveAttribute('aria-busy', 'true');
  });
});
