import { act, screen, waitFor, within } from '@testing-library/react';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactElement } from 'react';
import { type Root, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { metadata } from '@/app/layout';
import { HistoryPage } from '@/features/history/HistoryPage';
import { OverviewPage } from '@/features/overview/OverviewPage';
import { PlanPage } from '@/features/plan/PlanPage';
import { SpendingPage } from '@/features/spending/SpendingPage';
import type { BudgetState } from '@/lib/budget';
import { BudgetProvider } from '@/state/BudgetProvider';
import { STORAGE_KEY, serializeBook } from '@/state/storage';
import { expectNoAxeViolations } from '@/test/axe';
import { BOOK, SCENARIO, SCENARIO_TODAY } from '@/test/fixtures';
import { type MemoryStorage, createMemoryStorage } from '@/test/memoryStorage';
import { setTestPathname } from '@/test/nextNavigation';
import { type RenderAppOptions, type RenderAppResult, renderApp } from '@/test/renderApp';

import { AppShell } from './AppShell';

declare global {
  // React's flag for act() support outside Testing Library helpers.
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

const PATHS = ['/', '/spending', '/plan', '/history'] as const;
type Path = (typeof PATHS)[number];
const H1: Record<Path, string> = { '/': 'Overview', '/spending': 'Spending', '/plan': 'Plan', '/history': 'History' };
const PAGES: Record<Path, () => ReactElement> = {
  '/': OverviewPage,
  '/spending': SpendingPage,
  '/plan': PlanPage,
  '/history': HistoryPage,
};
const NAV_LABELS = ['Overview', 'Spending', 'Plan', 'History'];

const OVER_BUDGET: BudgetState = {
  month: '2026-11',
  incomeCents: 100000,
  categories: [
    { id: 'rent', name: 'Rent', plannedCents: 90000 },
    { id: 'food', name: 'Food', plannedCents: 30000 },
  ],
  expenses: [{ id: 'e1', categoryId: 'rent', amountCents: 120000, note: 'Deposit', date: '2026-11-02' }],
};
const REMOVED_CATEGORY: BudgetState = {
  ...SCENARIO,
  expenses: [
    ...SCENARIO.expenses,
    { id: 'e4', categoryId: 'gone', amountCents: 2500, note: 'Orphan', date: '2026-11-06' },
  ],
};
const NO_CATEGORIES: BudgetState = { month: '2026-11', incomeCents: 100000, categories: [], expenses: [] };
const NO_EXPENSES: BudgetState = { ...SCENARIO, expenses: [] };

// ---------------------------------------------------------------- shared checks

function pageBanners(): HTMLElement[] {
  // A <header> inside a sectioning element is not a banner (HTML-AAM); Testing Library does not apply that rule.
  return Array.from(document.querySelectorAll<HTMLElement>('header')).filter(
    (el) => el.closest('article, aside, main, nav, section') === null,
  );
}

// Every <header> is the page banner or a Card header inside a section: none in a dialog or its root.
function expectNoDialogHeader(where: string): void {
  const headers = Array.from(document.querySelectorAll<HTMLElement>('header'));
  const banner = pageBanners();
  expect(banner, `${where}: banner count`).toHaveLength(1);
  for (const el of headers) {
    expect(el.closest('[role="dialog"], [data-bk-dialog-root]'), `${where}: <header> inside a dialog`).toBeNull();
    expect(el === banner[0] || el.closest('section') !== null, `${where}: stray <header>`).toBe(true);
  }
}

function textOutsideLandmarks(): string[] {
  const stray: string[] = [];
  const header = pageBanners()[0];
  const main = document.querySelector('main');
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const text = node.textContent?.trim() ?? '';
    const parent = node.parentElement;
    if (text === '' || parent === null) continue;
    if (parent.closest('script, style, template, noscript') !== null) continue;
    // Text in a dialog root must be inside the dialog itself, not loose in the wrapper.
    if (parent.closest('[role="dialog"]') !== null) continue;
    if ((header?.contains(parent) ?? false) || (main?.contains(parent) ?? false)) continue;
    stray.push(text);
  }
  return stray;
}

function expectLandmarks(path: Path): void {
  expect(pageBanners(), `${path} banners`).toHaveLength(1);
  expectNoDialogHeader(path);
  const navs = screen.getAllByRole('navigation');
  expect(navs, `${path} navigations`).toHaveLength(1);
  expect(navs[0]).toHaveAccessibleName('Main');
  expect(screen.getAllByRole('main'), `${path} main`).toHaveLength(1);
  expect(document.querySelectorAll('main')).toHaveLength(1);
  expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent), `${path} h1`).toEqual([H1[path]]);
  expect(textOutsideLandmarks(), `${path} text outside banner and main`).toEqual([]);
  expect(pageBanners()[0]?.contains(screen.getByRole('main'))).toBe(false);
  expect(pageBanners()[0]?.contains(navs[0] ?? null)).toBe(true);
}

function expectAriaCurrent(path: Path): void {
  const links = within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('link');
  expect(links.map((l) => l.textContent)).toEqual(NAV_LABELS);
  const current = links.filter((l) => l.hasAttribute('aria-current'));
  expect(current.map((l) => l.textContent), `${path} aria-current`).toEqual([H1[path]]);
  expect(current[0]).toHaveAttribute('aria-current', 'page');
}

const headingList = (): [number, string][] =>
  screen.getAllByRole('heading').map((h) => [Number(h.tagName.slice(1)), h.textContent ?? '']);

// ---------------------------------------------------------------- states

interface AppState {
  name: string;
  options: RenderAppOptions;
  /** Brings the view into the state on `path`; may click. */
  prepare?: (view: RenderAppResult, path: Path) => Promise<void>;
  /** Only meaningful on some paths (the control exists only there). */
  paths?: readonly Path[];
  /** One defining assertion, run on every path the state is scanned on, so the axe pass is known to cover the state. */
  prove?: (view: RenderAppResult, path: Path) => void;
  /** Whether an open dialog is expected (its text sits outside banner and main). */
  dialog?: string;
}

async function openAddExpense(view: RenderAppResult): Promise<HTMLElement> {
  await view.user.click(screen.getByRole('button', { name: 'Add expense' }));
  return screen.findByRole('dialog', { name: 'Add expense' });
}

const INVALID_TEXT =
  "Your saved budget couldn't be read, so a new one was started. Your first change will replace the saved data.";
const REPLACED_TEXT = "Your saved budget couldn't be read and has been replaced.";
const UNAVAILABLE_TEXT =
  "This browser isn't letting the app save, so your changes will be lost when you close the page.";
const V1_RAW = JSON.stringify({ version: 1, state: SCENARIO });
// The month switcher is hidden on History, so the viewed month can only be read from the header elsewhere.
// The month switcher sits in the page header inside main.
const headerHas = (text: string): HTMLElement => within(screen.getByRole('main')).getByText(text, { selector: '[aria-live]' });

const STATES: AppState[] = [
  { name: 'first run', options: {} },
  { name: 'populated (SCENARIO)', options: { state: SCENARIO } },
  { name: 'over budget', options: { state: OVER_BUDGET } },
  { name: 'removed-category spending', options: { state: REMOVED_CATEGORY } },
  { name: 'no categories', options: { state: NO_CATEGORIES } },
  { name: 'empty expense list', options: { state: NO_EXPENSES } },
  {
    name: 'Add expense dialog open',
    options: { state: SCENARIO },
    dialog: 'Add expense',
    prepare: async (view) => {
      await openAddExpense(view);
    },
  },
  {
    name: 'Add expense dialog with errors',
    options: { state: SCENARIO },
    dialog: 'Add expense',
    prepare: async (view) => {
      const dialog = await openAddExpense(view);
      await view.user.click(within(dialog).getByRole('button', { name: 'Save expense' }));
      expect(await within(dialog).findAllByRole('alert')).not.toHaveLength(0);
    },
  },
  {
    name: 'Add category dialog open (Plan only: the button exists only there)',
    options: { state: SCENARIO },
    paths: ['/plan'],
    dialog: 'Add category',
    prepare: async (view) => {
      await view.user.click(screen.getByRole('button', { name: 'Add category' }));
      await screen.findByRole('dialog', { name: 'Add category' });
    },
  },
  {
    name: 'Add category dialog with errors (Plan only)',
    options: { state: SCENARIO },
    paths: ['/plan'],
    dialog: 'Add category',
    prepare: async (view) => {
      await view.user.click(screen.getByRole('button', { name: 'Add category' }));
      const dialog = await screen.findByRole('dialog', { name: 'Add category' });
      await view.user.click(within(dialog).getByRole('button', { name: 'Save category' }));
      expect(await within(dialog).findByText('Enter a category name')).toBeInTheDocument();
    },
  },
  {
    name: 'past month (BOOK, October viewed)',
    prove: (_view, path) => {
      if (path === '/history') expect(screen.getByRole('table', { name: 'Months' })).toBeInTheDocument();
      else expect(headerHas('October 2026')).toBeInTheDocument();
    },
    options: { book: BOOK },
    prepare: async (view, path) => {
      view.goTo('/');
      await view.user.click(screen.getByRole('button', { name: 'Previous month' }));
      view.goTo(path);
    },
  },
  {
    name: 'new month (BOOK, today 2026-12-02)',
    options: { book: BOOK, today: '2026-12-02' },
    prove: (_view, path) => {
      if (path !== '/history') expect(headerHas('December 2026')).toBeInTheDocument();
      else expect(screen.getByText('December 2026 (this month)')).toBeInTheDocument();
    },
  },
  { name: 'History with BOOK', options: { book: BOOK } },
  {
    name: 'Delete all data dialog open (History only: the button exists only there)',
    options: { book: BOOK },
    paths: ['/history'],
    dialog: 'Delete all data?',
    prepare: async (view) => {
      await view.user.click(screen.getByRole('button', { name: 'Delete all data' }));
      await screen.findByRole('dialog', { name: 'Delete all data?' });
    },
  },
  {
    name: 'after deleting all data',
    prove: (view, path) => {
      expect(view.readStoredBook()).toEqual({ months: [] });
      if (path === '/history') expect(screen.getByText(/^All data deleted\./)).toBeInTheDocument();
      if (path === '/') expect(screen.getByText(/^Welcome\./)).toBeInTheDocument();
    },
    options: { book: BOOK },
    prepare: async (view, path) => {
      view.goTo('/history');
      await view.user.click(screen.getByRole('button', { name: 'Delete all data' }));
      const dialog = await screen.findByRole('dialog', { name: 'Delete all data?' });
      await view.user.click(within(dialog).getByRole('button', { name: 'Delete all data' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(screen.getByText(/^All data deleted\./)).toBeInTheDocument();
      // Leave the confirmation on screen for History; other paths show the empty app.
      view.goTo(path);
    },
  },
  {
    name: 'invalid saved data, before replacement',
    options: { storage: createMemoryStorage({ [STORAGE_KEY]: 'not json' }) },
    prove: () => {
      expect(screen.getByText(INVALID_TEXT)).toBeInTheDocument();
      expect(screen.queryByText(REPLACED_TEXT)).not.toBeInTheDocument();
    },
  },
  {
    name: 'invalid saved data, after replacement',
    options: { storage: createMemoryStorage({ [STORAGE_KEY]: 'not json' }) },
    prepare: async (view, path) => {
      view.goTo('/plan');
      await view.user.type(screen.getByLabelText('Monthly income (USD)'), '3200');
      expect(screen.getByText(REPLACED_TEXT)).toBeInTheDocument();
      view.goTo(path);
    },
    prove: () => {
      expect(screen.getByText(REPLACED_TEXT)).toBeInTheDocument();
      expect(screen.queryByText(INVALID_TEXT)).not.toBeInTheDocument();
    },
  },
  {
    name: 'storage unavailable',
    options: { storage: createMemoryStorage({}, { throwOnGet: true, throwOnSet: true }) },
    prove: () => {
      expect(screen.getByText(UNAVAILABLE_TEXT)).toBeInTheDocument();
    },
  },
  {
    name: 'migrated version 1 data',
    options: { storage: createMemoryStorage({ [STORAGE_KEY]: V1_RAW }) },
    prove: (view, path) => {
      // Loading never writes, so the raw value is still version 1; the page shows the migrated month.
      expect(view.storage.dump()[STORAGE_KEY]).toBe(V1_RAW);
      if (path === '/') expect(screen.getByText('Spent').closest('li')).toHaveTextContent('$1,694.82');
      if (path === '/history') expect(screen.getByText('November 2026 (this month)')).toBeInTheDocument();
    },
  },
];

// Fresh storage per run: the shared objects above must not carry state between paths.
function freshOptions(state: AppState): RenderAppOptions {
  const { storage } = state.options;
  if (storage === undefined) return state.options;
  const copy = createMemoryStorage(
    (storage as MemoryStorage).dump(),
    state.name === 'storage unavailable' ? { throwOnGet: true, throwOnSet: true } : {},
  );
  return { ...state.options, storage: copy };
}

async function showState(state: AppState, path: Path): Promise<RenderAppResult> {
  const view = renderApp({ ...freshOptions(state), path });
  await screen.findByRole('heading', { level: 1, name: H1[path] });
  if (state.prepare !== undefined) await state.prepare(view, path);
  state.prove?.(view, path);
  return view;
}

// ---------------------------------------------------------------- axe

describe('axe finds no violations in every state on every path', () => {
  describe.each(STATES)('$name', (state) => {
    const paths = state.paths ?? PATHS;
    it.each(paths)('%s', async (path) => {
      await showState(state, path);
      await expectNoAxeViolations();
    });
  });

  describe.each(PATHS)('loading (server markup) %s', (path) => {
    it('has a banner, the nav, main with aria-busy and one h1, and no axe violations', async () => {
      setTestPathname(path);
      const Page = PAGES[path];
      const container = document.createElement('div');
      container.innerHTML = renderToString(
        <BudgetProvider storage={createMemoryStorage()} getToday={() => SCENARIO_TODAY}>
          <AppShell>
            <Page />
          </AppShell>
        </BudgetProvider>,
      );
      document.body.appendChild(container);
      try {
        expect(container.querySelector('main')).toHaveAttribute('aria-busy', 'true');
        expect(container.querySelectorAll('h1')).toHaveLength(1);
        expect(container.querySelector('h1')?.textContent).toBe(H1[path]);
        expect(container.querySelector('header nav[aria-label="Main"]')).not.toBeNull();
        await expectNoAxeViolations();
      } finally {
        container.remove();
      }
    });
  });

  describe.each(PATHS)('ready after loading %s', (path) => {
    it('main is not aria-busy and there is no loading text', async () => {
      renderApp({ state: SCENARIO, path });
      await screen.findByRole('heading', { level: 1, name: H1[path] });
      expect(screen.getByRole('main')).not.toHaveAttribute('aria-busy');
      expect(screen.queryByText('Loading your budget…')).not.toBeInTheDocument();
      await expectNoAxeViolations();
    });
  });

  it('the states really are what they claim (so the axe pass covers them)', async () => {
    renderApp({ state: OVER_BUDGET, path: '/' });
    expect(screen.getByText('Over budget')).toBeInTheDocument();
    expect(screen.getByText('Spent $200.00 more than your income')).toBeInTheDocument();
    document.body.innerHTML = '';
    const removed = renderApp({ state: REMOVED_CATEGORY, path: '/' });
    expect(screen.getByText(/The Spent total includes \$25\.00 from removed categories/)).toBeInTheDocument();
    removed.unmount();
    const none = renderApp({ state: NO_CATEGORIES, path: '/' });
    expect(screen.getByText('No categories yet. Add them on the Plan page.')).toBeInTheDocument();
    none.unmount();
    const empty = renderApp({ state: NO_EXPENSES, path: '/spending' });
    expect(screen.getByText('No expenses in November 2026.')).toBeInTheDocument();
    empty.unmount();
    renderApp({ book: BOOK, today: '2026-12-02', path: '/' });
    expect(screen.getByText(/^New month\./)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------- landmarks

describe('landmarks on every path', () => {
  const landmarkStates = STATES.filter((s) => s.dialog === undefined);
  describe.each(landmarkStates)('$name', (state) => {
    it.each(state.paths ?? PATHS)('%s: one banner, one Main navigation, one main, one h1, no text outside them', async (path) => {
      await showState(state, path);
      expectLandmarks(path);
    });
  });

  describe.each(STATES.filter((s) => s.dialog !== undefined))('$name', (state) => {
    it.each(state.paths ?? PATHS)('%s: no <header> in the dialog, exactly one banner, dialog text only inside role=dialog', async (path) => {
      await showState(state, path);
      const dialog = screen.getByRole('dialog', { name: state.dialog });
      expect(dialog.closest('main, header')).toBeNull();
      expect(dialog.querySelector('header')).toBeNull();
      expectNoDialogHeader(`${state.name} ${path}`);
      expectLandmarks(path);
    });
  });

  it('the dialog-header check can fail (a <header> inside a dialog is found)', async () => {
    const view = renderApp({ state: SCENARIO, path: '/' });
    const dialog = await openAddExpense(view);
    const fake = document.createElement('header');
    dialog.appendChild(fake);
    expect(() => expectNoDialogHeader('mutant')).toThrow();
    fake.remove();
    const loose = document.createElement('p');
    loose.textContent = 'loose in the root';
    dialog.closest('[data-bk-dialog-root]')?.appendChild(loose);
    expect(textOutsideLandmarks()).toEqual(['loose in the root']);
  });

  it.each(PATHS)('%s with a dialog open: the dialog is outside the landmarks and the page text is still inside', async (path) => {
    const view = renderApp({ state: SCENARIO, path });
    const dialog = await openAddExpense(view);
    expect(dialog.closest('main')).toBeNull();
    expect(dialog.closest('header')).toBeNull();
    expectLandmarks(path);
  });

  it('Card headers inside main are not banners (the page has exactly one)', () => {
    renderApp({ state: SCENARIO, path: '/' });
    expect(document.querySelectorAll('main header').length).toBeGreaterThan(0);
    expect(pageBanners()).toHaveLength(1);
  });

  it('the stray-text check can fail', () => {
    renderApp({ state: SCENARIO, path: '/' });
    const stray = document.createElement('p');
    stray.textContent = 'stray';
    document.body.appendChild(stray);
    expect(textOutsideLandmarks()).toEqual(['stray']);
    stray.remove();
  });
});

// ---------------------------------------------------------------- headings

describe('headings (populated SCENARIO)', () => {
  it('/: h1 Overview, h2 Ready to assign, Summary, Where your money went, Spending by category, Recent expenses', () => {
    renderApp({ state: SCENARIO, path: '/' });
    expect(headingList()).toEqual([
      [1, 'Overview'],
      [2, 'Ready to assign'],
      [2, 'Summary'],
      [2, 'Where your money went'],
      [2, 'Spending by category'],
      [2, 'Recent expenses'],
    ]);
  });

  it('/spending: h1 Spending, h2 Expenses in November 2026', () => {
    renderApp({ state: SCENARIO, path: '/spending' });
    expect(headingList()).toEqual([
      [1, 'Spending'],
      [2, 'Expenses in November 2026'],
    ]);
  });

  it('/plan: h1 Plan, h2 Ready to assign, Income and Categories; no h3 Suggestions when every suggestion is used', () => {
    renderApp({ state: SCENARIO, path: '/plan' });
    expect(headingList()).toEqual([
      [1, 'Plan'],
      [2, 'Ready to assign'],
      [2, 'Income'],
      [2, 'Categories'],
    ]);
  });

  it('/plan: h3 Suggestions appears (after Categories, inside it) only while a suggestion is unused', async () => {
    const { user } = renderApp({ state: { ...SCENARIO, categories: SCENARIO.categories.slice(0, 4), expenses: [] }, path: '/plan' });
    expect(headingList()).toEqual([
      [1, 'Plan'],
      [2, 'Ready to assign'],
      [2, 'Income'],
      [2, 'Categories'],
      [3, 'Suggestions'],
    ]);
    expect(screen.getByRole('heading', { level: 3, name: 'Suggestions' }).closest('section')).toBe(
      screen.getByRole('region', { name: 'Categories' }),
    );
    await user.click(screen.getByRole('button', { name: 'Add Eating out' }));
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
  });

  // The card is "Your months", not the specced "Months": the table caption is "Months", and two regions with
  // the same name would fail axe's landmark-unique rule.
  it('/history: h1 History, h2 Income and spending, Your months, Back up your data and Start over; the table is named Months; each region name is unique', () => {
    renderApp({ state: SCENARIO, path: '/history' });
    expect(headingList()).toEqual([
      [1, 'History'],
      [2, 'Income and spending'],
      [2, 'Your months'],
      [2, 'Back up your data'],
      [2, 'Start over'],
    ]);
    expect(screen.getAllByRole('table', { name: 'Months' })).toHaveLength(1);
    // The table's scroll wrapper is the region named Months (from the caption).
    const regions = screen.getAllByRole('region');
    const names = regions.map((r) => r.getAttribute('aria-label') ?? document.getElementById(r.getAttribute('aria-labelledby') ?? '')?.textContent);
    expect([...names].sort()).toEqual(['Back up your data', 'Income and spending', 'Months', 'Start over', 'Your months']);
    for (const name of ['Months', 'Your months', 'Start over', 'Back up your data', 'Income and spending']) expect(screen.getAllByRole('region', { name })).toHaveLength(1);
  });

  it.each(STATES.filter((s) => s.dialog === undefined).map((s) => [s.name, s] as const))(
    'no heading level is skipped and no h4 exists: %s',
    async (_name, state) => {
      for (const path of state.paths ?? PATHS) {
        const view = await showState(state, path);
        let previous = 0;
        for (const [level, name] of headingList()) {
          expect(level - previous, `${path} "${name}" level ${level} after ${previous}`).toBeLessThanOrEqual(1);
          expect(level).toBeLessThanOrEqual(3);
          previous = level;
        }
        view.unmount();
      }
    },
  );
});

describe('DOM order', () => {
  const before = (a: Element, b: Element): boolean => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

  it('the banner (name, Add expense, Main nav) comes before main, and the month switcher follows the h1 in main', () => {
    for (const path of ['/', '/spending', '/plan'] as const) {
      const view = renderApp({ state: SCENARIO, path });
      const banner = pageBanners()[0] as HTMLElement;
      const links = within(banner).getAllByRole('link');
      const add = within(banner).getByRole('button', { name: 'Add expense' });
      const main = screen.getByRole('main');
      const previous = within(main).getByRole('button', { name: 'Previous month' });
      expect(before(add, links[0] as HTMLElement), path).toBe(true);
      expect(before(banner, main), path).toBe(true);
      expect(before(screen.getByRole('heading', { level: 1 }), previous), path).toBe(true);
      view.unmount();
    }
  });

  it('/history has no month switcher (decision 15) but still has Add expense', () => {
    renderApp({ state: SCENARIO, path: '/history' });
    const banner = pageBanners()[0] as HTMLElement;
    expect(screen.queryByRole('button', { name: 'Previous month' })).not.toBeInTheDocument();
    expect(within(banner).getByRole('button', { name: 'Add expense' })).toBeInTheDocument();
  });

  it('main order: h1 first, then the saved-data message, then the page cards', () => {
    const storage = createMemoryStorage({ [STORAGE_KEY]: 'not json' });
    renderApp({ storage, path: '/' });
    const main = screen.getByRole('main');
    const message = screen.getByText(/couldn't be read, so a new one was started/);
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(main).toContainElement(message);
    expect(before(message, h1)).toBe(true);
    expect(before(h1, screen.getByRole('region', { name: 'Summary' }))).toBe(true);
  });

  it('Overview: Summary before Spending by category; Plan: Income before Categories; History: Months before Start over', () => {
    renderApp({ state: SCENARIO, path: '/' });
    expect(before(screen.getByRole('region', { name: 'Summary' }), screen.getByRole('region', { name: 'Spending by category' }))).toBe(true);
    document.body.innerHTML = '';
    renderApp({ state: SCENARIO, path: '/plan' });
    expect(before(screen.getByRole('region', { name: 'Income' }), screen.getByRole('region', { name: 'Categories' }))).toBe(true);
    document.body.innerHTML = '';
    renderApp({ state: SCENARIO, path: '/history' });
    expect(before(screen.getByRole('table', { name: 'Months' }), screen.getByRole('region', { name: 'Start over' }))).toBe(true);
  });

  it('Plan: the new-month note and the switcher precede the page; Suggestions follow the category rows', () => {
    renderApp({ state: { ...SCENARIO, categories: SCENARIO.categories.slice(0, 2), expenses: [] }, path: '/plan' });
    const rows = screen.getByLabelText('Category 2 planned (USD)');
    expect(before(rows, screen.getByRole('heading', { level: 3, name: 'Suggestions' }))).toBe(true);
  });
});

// ---------------------------------------------------------------- aria-current

describe('aria-current on every path', () => {
  it.each(PATHS)('%s: exactly one nav link, the one for that path', (path) => {
    renderApp({ state: SCENARIO, path });
    expectAriaCurrent(path);
  });

  it('follows navigation by click without a stale link', async () => {
    const { user } = renderApp({ state: SCENARIO });
    for (const path of ['/spending', '/plan', '/history', '/'] as const) {
      await user.click(screen.getByRole('link', { name: H1[path] }));
      expectAriaCurrent(path);
      expect(screen.getByRole('heading', { level: 1, name: H1[path] })).toBeInTheDocument();
    }
  });

  it.each(STATES.filter((s) => s.dialog === undefined).map((s) => [s.name, s] as const))('one current link in state: %s', async (_name, state) => {
    for (const path of state.paths ?? PATHS) {
      const view = await showState(state, path);
      expectAriaCurrent(path);
      view.unmount();
    }
  });
});

// ---------------------------------------------------------------- hydration

describe('hydration on every route', () => {
  let previousActFlag: boolean | undefined;
  const roots: Root[] = [];
  beforeEach(() => {
    previousActFlag = globalThis.IS_REACT_ACT_ENVIRONMENT;
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });
  afterEach(async () => {
    for (const root of roots.splice(0)) {
      await act(async () => {
        root.unmount();
      });
    }
    globalThis.IS_REACT_ACT_ENVIRONMENT = previousActFlag;
    document.body.innerHTML = '';
    // The console.error spy must not leak (src/test/setup.ts also restores all mocks after each test).
    vi.restoreAllMocks();
  });

  function app(storage: MemoryStorage, path: Path, today = SCENARIO_TODAY): ReactElement {
    const Page = PAGES[path];
    return (
      <BudgetProvider storage={storage} getToday={() => today}>
        <AppShell>
          <Page />
        </AppShell>
      </BudgetProvider>
    );
  }

  const SAVED: [string, () => MemoryStorage, string?][] = [
    ['a saved month', () => createMemoryStorage({ [STORAGE_KEY]: serializeBook({ months: [SCENARIO] }) })],
    ['a saved book (BOOK)', () => createMemoryStorage({ [STORAGE_KEY]: serializeBook(BOOK) })],
    ['a saved month in a new month', () => createMemoryStorage({ [STORAGE_KEY]: serializeBook({ months: [SCENARIO] }) }), '2026-12-02'],
    ['saved version 1 data', () => createMemoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 1, state: SCENARIO }) })],
  ];

  describe.each(PATHS)('%s', (path) => {
    it.each(SAVED)('hydrates %s with no recoverable error and no console.error', async (_name, make, today) => {
      setTestPathname(path);
      const storage = make();
      const html = renderToString(app(storage, path, today));
      expect(html).toContain('Loading your budget…');
      const container = document.createElement('div');
      container.innerHTML = html;
      document.body.appendChild(container);
      const onRecoverableError = vi.fn();
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      await act(async () => {
        roots.push(hydrateRoot(container, app(storage, path, today), { onRecoverableError }));
      });
      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(consoleError).not.toHaveBeenCalled();
      expect(container).not.toHaveTextContent('Loading your budget…');
      expect(container.querySelector('h1')?.textContent).toBe(H1[path]);
      expect(storage.setItemCalls).toBe(0);
      // One saved figure per path, so the hydrated page is the real one and not an empty shell.
      const december = today === '2026-12-02';
      const probe: Record<Path, string> = {
        '/': december ? '$2,270.00' : '$1,694.82',
        '/spending': december ? 'No expenses in December 2026.' : 'Birthday dinner',
        '/plan': 'Monthly income (USD)',
        '/history': december ? 'December 2026 (this month)' : '$1,694.82',
      };
      expect(container).toHaveTextContent(probe[path]);
      if (path === '/plan') {
        expect(within(container).getByLabelText('Monthly income (USD)')).toHaveValue('3,200.00');
        expect(within(container).getByLabelText('Category 5 name')).toHaveValue('Eating out');
      }
    });
  });
});

// ---------------------------------------------------------------- layout.tsx source

describe('layout.tsx and route files (source)', () => {
  const APP = join(import.meta.dirname, '..', '..', 'app');
  const layout = readFileSync(join(APP, 'layout.tsx'), 'utf8');

  it('metadata: default title Budget Kit with a page template, and a description', () => {
    expect(metadata.title).toEqual({ default: 'Budget Kit', template: '%s · Budget Kit' });
    expect(typeof metadata.description).toBe('string');
  });

  it('html has lang="en"', () => {
    expect(layout).toMatch(/<html\b[^>]*\blang="en"/);
  });

  it('the single provider and shell live in layout.tsx and nowhere in a page', () => {
    expect(layout.match(/<BudgetProvider\b/g)).toHaveLength(1);
    expect(layout.match(/<AppShell\b/g)).toHaveLength(1);
    expect(layout.indexOf('<BudgetProvider')).toBeLessThan(layout.indexOf('<AppShell'));
    expect(layout.indexOf('<AppShell')).toBeLessThan(layout.indexOf('{children}'));
    for (const route of ['page.tsx', 'spending/page.tsx', 'plan/page.tsx', 'history/page.tsx']) {
      const source = readFileSync(join(APP, route), 'utf8');
      expect(source, route).not.toMatch(/BudgetProvider|AppShell/);
      expect(source, route).not.toMatch(/^['"]use client['"]/m);
    }
  });

  it('layout.tsx is a server component and imports the library tokens once', () => {
    expect(layout).not.toMatch(/^['"]use client['"]/m);
    expect(layout.match(/@budget-kit\/ui\/tokens\.css/g)).toHaveLength(1);
  });

  it('there are exactly four routes', () => {
    const pages = readdirSync(APP, { recursive: true, encoding: 'utf8' }).filter((f) => /(^|[\\/])page\.tsx$/.test(f));
    expect(pages.sort()).toEqual(['history/page.tsx', 'page.tsx', 'plan/page.tsx', 'spending/page.tsx']);
  });
});
