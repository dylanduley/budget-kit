import { screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { BudgetBook } from '@/lib/months';
import { BudgetProvider } from '@/state/BudgetProvider';
import { BOOK, OCTOBER, SCENARIO } from '@/test/fixtures';
import { createMemoryStorage } from '@/test/memoryStorage';
import { setTestPathname } from '@/test/nextNavigation';
import { renderApp } from '@/test/renderApp';

import { AppShell } from './AppShell';

const SEPTEMBER = { ...OCTOBER, month: '2026-09', expenses: [] };
const THREE: BudgetBook = { months: [SEPTEMBER, OCTOBER, SCENARIO] };

function header(): HTMLElement {
  return document.querySelector('header') as HTMLElement;
}
function actionSlot(): HTMLElement {
  return header().querySelector('[data-part="action"]') as HTMLElement;
}

function nav(): HTMLElement {
  return within(header()).getByRole('navigation', { name: 'Main' });
}

function previousButton(): HTMLElement {
  return screen.getByRole('button', { name: 'Previous month' });
}

// DOM position: negative when a comes before b.
function before(a: Node, b: Node): boolean {
  return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

describe('sidebar banner: DOM order and containment', () => {
  it.each(['/', '/spending', '/plan'])(
    '%s: the banner holds the brand, Add expense and the Main navigation; the month switcher is in the page header',
    (path) => {
      renderApp({ state: SCENARIO, path });
      const brand = within(header()).getByText('Budget Kit');
      const add = within(actionSlot()).getByRole('button', { name: 'Add expense' });
      expect(before(brand, add)).toBe(true);
      expect(before(add, nav())).toBe(true);
      expect(header().contains(previousButton())).toBe(false);
      expect(screen.getByRole('main').contains(previousButton())).toBe(true);
      expect(before(screen.getByRole('heading', { level: 1 }), previousButton())).toBe(true);
    },
  );

  it('History: no month switcher, and the banner is the same as on every other page', () => {
    renderApp({ state: SCENARIO, path: '/history' });
    expect(screen.queryByRole('button', { name: 'Previous month' })).not.toBeInTheDocument();
    expect(within(actionSlot()).getByRole('button', { name: 'Add expense' })).toBeInTheDocument();
    expect(nav()).toBeInTheDocument();
  });

  it('past month: the note sits in main, after the switcher and before the page content', async () => {
    const { user } = renderApp({ book: BOOK });
    await user.click(previousButton());
    const note = within(screen.getByRole('main')).getByText(/past month/);
    expect(before(screen.getByRole('button', { name: 'Next month' }), note)).toBe(true);
    expect(before(note, screen.getByRole('region', { name: 'Ready to assign' }))).toBe(true);
  });

  it('Add expense is not inside the NavBar or the switcher', () => {
    renderApp({ state: SCENARIO });
    const add = screen.getByRole('button', { name: 'Add expense' });
    expect(nav().contains(add)).toBe(false);
    const switcher = (previousButton().parentElement as HTMLElement).parentElement as HTMLElement;
    expect(switcher.contains(add)).toBe(false);
  });

  it('the NavBar is the sidebar variant and every link has an icon and its text', () => {
    renderApp({ state: SCENARIO });
    expect(nav()).toHaveAttribute('data-variant', 'sidebar');
    for (const name of ['Overview', 'Spending', 'Plan', 'History']) {
      const link = within(nav()).getByRole('link', { name });
      expect(link.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
      expect(link).toHaveTextContent(name);
    }
  });

  it('the switcher buttons are icon buttons named "Previous month" and "Next month"', () => {
    renderApp({ book: BOOK });
    for (const name of ['Previous month', 'Next month']) {
      const button = screen.getByRole('button', { name });
      expect(button).toHaveAttribute('aria-label', name);
      expect(button.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
      expect(button.textContent).toBe('');
    }
  });

  it('seeded BOOK: from History, Tab goes to Previous month, and the next Tab skips the disabled Next month', async () => {
    const { user } = renderApp({ book: BOOK });
    screen.getByRole('link', { name: 'History' }).focus();
    await user.tab();
    expect(previousButton()).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Assign money' })).toHaveFocus();
  });

  it('with both buttons enabled: Previous month, Next month (the month label is not a stop)', async () => {
    const { user } = renderApp({ book: THREE });
    await user.click(previousButton());
    screen.getByRole('link', { name: 'History' }).focus();
    await user.tab();
    expect(previousButton()).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Next month' })).toHaveFocus();
  });

  it('full order: Add expense, four links, Previous month, Next month', async () => {
    const { user } = renderApp({ book: THREE });
    await user.click(previousButton());
    (document.activeElement as HTMLElement).blur();
    const seen: string[] = [];
    for (let i = 0; i < 7; i += 1) {
      await user.tab();
      const el = document.activeElement as HTMLElement;
      seen.push(el.getAttribute('aria-label') ?? el.textContent ?? '');
    }
    expect(seen).toEqual(['Add expense', 'Overview', 'Spending', 'Plan', 'History', 'Previous month', 'Next month']);
  });

  it('loading (server render): brand and NavBar render, no Add expense and no switcher', () => {
    setTestPathname('/');
    const container = document.createElement('div');
    container.innerHTML = renderToString(
      <BudgetProvider storage={createMemoryStorage()} getToday={() => '2026-11-14'}>
        <AppShell>
          <p>child</p>
        </AppShell>
      </BudgetProvider>,
    );
    const head = container.querySelector('header') as HTMLElement;
    expect(head.textContent).toContain('Budget Kit');
    expect(head.querySelector('nav')).not.toBeNull();
    expect(container.textContent).not.toContain('Add expense');
    expect(container.querySelector('button')).toBeNull();
  });
});

describe('sidebar banner: switcher behaviour unchanged', () => {
  it('current month: Previous enabled, Next natively disabled; first run both disabled', () => {
    const { unmount } = renderApp({ book: BOOK });
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next month' })).toHaveAttribute('disabled');
    unmount();
    renderApp({});
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
  });

  it('month label stays aria-live polite and shows the viewed month', () => {
    renderApp({ book: BOOK });
    const label = screen.getByText('November 2026');
    expect(label).toHaveAttribute('aria-live', 'polite');
  });

  it('pressing Previous to the oldest month moves focus to Next month; pressing Next back to the newest moves it to Previous month', async () => {
    const { user } = renderApp({ book: BOOK });
    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByText('October 2026')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByRole('button', { name: 'Next month' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('button', { name: 'Previous month' })).toHaveFocus();
  });

  it('keyboard: Enter on Previous month switches the month and shows the past-month note', async () => {
    const { user } = renderApp({ book: BOOK });
    screen.getByRole('button', { name: 'Previous month' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByText("You're looking at a past month. Changes are saved to October 2026.")).toBeInTheDocument();
  });
});
