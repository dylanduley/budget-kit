import { render } from '@testing-library/react';

import { Icon } from './Icon';

describe('Icon', () => {
  it('is hidden from assistive technology and sized', () => {
    const { container } = render(<Icon name="plus" size={16} />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('width', '16');
    expect(svg).toHaveAttribute('data-icon', 'plus');
  });
});
