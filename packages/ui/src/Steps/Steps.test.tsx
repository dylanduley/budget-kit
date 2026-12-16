import { render, screen } from '@testing-library/react';

import { Steps } from './Steps';

describe('Steps', () => {
  const steps = [
    { title: 'One', status: 'done' as const },
    { title: 'Two', description: 'Second', status: 'current' as const },
    { title: 'Three', status: 'upcoming' as const },
  ];

  it('is an ordered list whose items say their status in text', () => {
    render(<Steps steps={steps} />);
    const items = screen.getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual(['One (Done)', '2Two (Current step)Second', '3Three (Not started)']);
    expect(screen.getByRole('list').tagName).toBe('OL');
  });

  it('marks only the current step with aria-current="step" and has no controls', () => {
    render(<Steps steps={steps} />);
    const items = screen.getAllByRole('listitem');
    expect(items.map((li) => li.getAttribute('aria-current'))).toEqual([null, 'step', null]);
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
