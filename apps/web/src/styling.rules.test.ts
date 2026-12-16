import { screen } from '@testing-library/react';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

import { SCENARIO } from '@/test/fixtures';
import { STORAGE_KEY } from '@/state/storage';
import { createMemoryStorage } from '@/test/memoryStorage';
import { renderApp } from '@/test/renderApp';

const SRC = join(import.meta.dirname);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const allFiles = walk(SRC);
const isTest = (file: string): boolean => /\.test\.tsx?$/.test(file);
const rel = (file: string): string => relative(SRC, file).split('\\').join('/');
const codeFiles = allFiles.filter((f) => /\.tsx?$/.test(f) && !isTest(f));
const featureFiles = codeFiles.filter((f) => rel(f).startsWith('features/'));
const read = (file: string): string => readFileSync(file, 'utf8');
const stripComments = (code: string): string =>
  code.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

function lineOf(code: string, index: number): number {
  return code.slice(0, index).split('\n').length;
}

describe('the scan sees the app', () => {
  // Every shell, page and screen file. A new file under features/ must be added here on purpose, so it is scanned knowingly.
  const EXPECTED_FEATURE_FILES = [
    'features/dashboard/Dashboard.tsx',
    'features/dashboard/GettingStarted.tsx',
    'features/expenses/AddExpense.tsx',
    'features/expenses/EditExpenseDialog.tsx',
    'features/expenses/ExpenseDialogForm.tsx',
    'features/expenses/ExpenseList.tsx',
    'features/expenses/expenseForm.ts',
    'features/history/BackupCard.tsx',
    'features/history/DeleteAllData.tsx',
    'features/history/HistoryInsights.tsx',
    'features/history/HistoryPage.tsx',
    'features/history/MonthsTable.tsx',
    'features/month/MonthSwitcher.tsx',
    'features/overview/OverviewPage.tsx',
    'features/plan/AddCategoryDialog.tsx',
    'features/plan/CategoriesCard.tsx',
    'features/plan/CategoryRow.tsx',
    'features/plan/IncomeCard.tsx',
    'features/plan/PlanPage.tsx',
    'features/plan/ReadyToAssign.tsx',
    'features/plan/Suggestions.tsx',
    'features/plan/actionMessage.ts',
    'features/shell/AppShell.tsx',
    'features/shell/navItems.ts',
    'features/spending/SpendingPage.tsx',
  ];

  it('names every shell, page and screen file under features/ (and nothing else is hiding there)', () => {
    expect(featureFiles.map(rel).sort()).toEqual([...EXPECTED_FEATURE_FILES].sort());
  });

  it('finds the seven features/plan component files, the four pages, the shell, the state and the layout', () => {
    const names = codeFiles.map(rel);
    for (const expected of [
      ...EXPECTED_FEATURE_FILES,
      'state/BudgetProvider.tsx',
      'state/storage.ts',
      'state/budgetReducer.ts',
      'app/layout.tsx',
      'app/page.tsx',
      'app/spending/page.tsx',
      'app/plan/page.tsx',
      'app/history/page.tsx',
    ]) {
      expect(names).toContain(expected);
    }
    expect(names.filter((n) => n.startsWith('features/plan/') && n.endsWith('.tsx'))).toHaveLength(7);
    expect(names.some((n) => n.endsWith('.test.tsx'))).toBe(false);
  });
});

describe('every MoneyField has a label ending in (USD)', () => {
  it('source: each <MoneyField> has a label ending " (USD)"', () => {
    let found = 0;
    for (const file of codeFiles) {
      const code = stripComments(read(file));
      for (const match of code.matchAll(/<MoneyField\b/g)) {
        found += 1;
        const start = match.index ?? 0;
        // Every MoneyField here closes with "/>" after its props.
        const end = code.indexOf('/>', start);
        const tag = code.slice(start, end);
        expect(tag, `${rel(file)}:${lineOf(code, start)}`).toMatch(/\blabel=(?:"[^"]* \(USD\)"|\{`[^`]* \(USD\)`\})/);
      }
    }
    // IncomeCard, CategoryRow, AddCategoryDialog, ExpenseDialogForm (counted with grep over non-test .tsx files).
    expect(found).toBe(4);
  });

  it('populated state: every money textbox is named "... (USD)" and the others are name/note fields', () => {
    renderApp({ state: SCENARIO, path: '/plan' });
    const boxes = screen.getAllByRole('textbox');
    const money = boxes.filter((b) => b.getAttribute('inputmode') === 'decimal');
    expect(money.length).toBe(1 + SCENARIO.categories.length);
    for (const box of money) expect(box).toHaveAccessibleName(/ \(USD\)$/);
    for (const box of boxes.filter((b) => !money.includes(b))) {
      expect(box.getAttribute('aria-label') ?? (box as HTMLInputElement).labels?.[0]?.textContent ?? '').not.toMatch(/USD/);
    }
    expect(money.map((b) => (b as HTMLInputElement).labels?.[0]?.textContent)).toEqual([
      'Monthly income (USD)',
      'Category 1 planned (USD)',
      'Category 2 planned (USD)',
      'Category 3 planned (USD)',
      'Category 4 planned (USD)',
      'Category 5 planned (USD)',
    ]);
  });
});

describe('alerts and live regions', () => {
  it('the only role="alert" is <p role="alert" data-part="action-error">', () => {
    let found = 0;
    for (const file of codeFiles) {
      const code = stripComments(read(file));
      for (const match of code.matchAll(/role\s*[=:]\s*\{?\s*['"]alert['"]/g)) {
        found += 1;
        const at = match.index ?? 0;
        const open = code.lastIndexOf('<', at);
        const close = code.indexOf('>', at);
        const tag = code.slice(open, close + 1);
        const where = `${rel(file)}:${lineOf(code, at)}`;
        expect(tag.startsWith('<p\n') || tag.startsWith('<p '), `${where} must be on a <p>`).toBe(true);
        expect(tag, where).toMatch(/data-part="action-error"/);
      }
    }
    // Suggestions, CategoryRow, CategoriesCard (quick fill), AddCategoryDialog, ExpenseList, ExpenseDialogForm,
    // DeleteAllData (grep over non-test .tsx files).
    expect(found).toBe(7);
  });

  it('app code writes no role="status", aria-atomic or aria-relevant, and exactly one raw aria-live (the month label)', () => {
    const liveMatches: string[] = [];
    for (const file of codeFiles) {
      const code = stripComments(read(file));
      expect(code, rel(file)).not.toMatch(/role\s*[=:]\s*\{?\s*['"]status['"]/);
      expect(code, rel(file)).not.toMatch(/aria-atomic|ariaAtomic|aria-relevant|ariaRelevant/);
      for (const match of code.matchAll(/aria-live|ariaLive/g)) {
        const at = match.index ?? 0;
        const tagStart = code.lastIndexOf('<', at);
        const tag = code.slice(tagStart, code.indexOf('>', at));
        liveMatches.push(rel(file));
        expect(tag.startsWith('<p\n') || tag.startsWith('<p '), `${rel(file)} must be on a <p>`).toBe(true);
        expect(tag, rel(file)).toMatch(/aria-live="polite"/);
      }
    }
    expect(liveMatches).toEqual(['features/month/MonthSwitcher.tsx']);
  });

  it('<StatusMessage> is used exactly once in each of the four announcing files and nowhere else', () => {
    const counts: Record<string, number> = {};
    for (const file of codeFiles) {
      const count = Array.from(stripComments(read(file)).matchAll(/<StatusMessage\b/g)).length;
      if (count > 0) counts[rel(file)] = count;
    }
    expect(counts).toEqual({
      'features/expenses/AddExpense.tsx': 1,
      'features/expenses/ExpenseList.tsx': 1,
      'features/plan/CategoriesCard.tsx': 1,
      'features/shell/AppShell.tsx': 1,
    });
  });

  it('every live region on the page is a library StatusMessage or the month label', () => {
    const table = [
      { path: '/', messages: 1, labels: 1 },
      { path: '/spending', messages: 2, labels: 1 },
      { path: '/plan', messages: 2, labels: 1 },
      { path: '/history', messages: 1, labels: 0 },
    ];
    for (const { path, messages, labels } of table) {
      for (const options of [{ state: SCENARIO }, { storage: createMemoryStorage({ [STORAGE_KEY]: 'not json' }) }]) {
        const view = renderApp({ ...options, path });
        const live = Array.from(document.querySelectorAll('[role="status"], [aria-live]'));
        const library = live.filter((el) => el.getAttribute('data-part') === 'status-message');
        const rest = live.filter((el) => el.getAttribute('data-part') !== 'status-message');
        expect(library, path).toHaveLength(messages);
        expect(rest, path).toHaveLength(labels);
        for (const el of rest) {
          expect(el.tagName, path).toBe('P');
          expect(el.getAttribute('aria-live'), path).toBe('polite');
          expect(screen.getByRole('main').contains(el), path).toBe(true);
          expect(el.textContent, path).toBe('November 2026');
        }
        view.unmount();
      }
    }
  });
});

function matchingBrace(code: string, open: number): number {
  let depth = 0;
  for (let i = open; i < code.length; i += 1) {
    if (code[i] === '{') depth += 1;
    else if (code[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

describe('every action call is in a try whose catch shows a message', () => {
  it('each actions.<name>( call in features/ is inside a try block followed by a catch that sets or returns a message', () => {
    let calls = 0;
    for (const file of featureFiles) {
      const code = stripComments(read(file));
      const tries = Array.from(code.matchAll(/\btry\s*\{/g)).map((m) => {
        const open = code.indexOf('{', m.index ?? 0);
        const close = matchingBrace(code, open);
        const rest = code.slice(close + 1);
        const catchMatch = /^\s*catch\s*(?:\(\s*\w+(?:\s*:\s*\w+)?\s*\))?\s*\{/.exec(rest);
        const catchOpen = catchMatch === null ? -1 : close + 1 + catchMatch[0].length - 1;
        const catchClose = catchOpen < 0 ? -1 : matchingBrace(code, catchOpen);
        return { open, close, catchBody: catchOpen < 0 ? null : code.slice(catchOpen, catchClose + 1) };
      });
      for (const match of code.matchAll(/\bactions\.(\w+)\(/g)) {
        calls += 1;
        const at = match.index ?? 0;
        const where = `${rel(file)}:${lineOf(code, at)} actions.${match[1]}`;
        const enclosing = tries.find((t) => at > t.open && at < t.close);
        expect(enclosing, `${where} is not inside a try block`).toBeDefined();
        expect(enclosing?.catchBody, `${where}: try has no catch`).not.toBeNull();
        expect(enclosing?.catchBody ?? '', `${where}: catch shows no message`).toMatch(/\bset[A-Z]\w*\(|\breturn\b/);
      }
    }
    // setIncome, updateCategory x2 (CategoryRow), setPlannedAmounts (CategoriesCard quick fill), addCategory x2 (Suggestions,
    // AddCategoryDialog), removeCategory, addExpense, updateExpense, deleteExpense, deleteAllData: 11 call sites
    // found by grep 'actions\.[A-Za-z]*(' over features/**/*.tsx.
    expect(calls).toBe(11);
  });

  it('actions are never destructured or aliased (which would hide a call from the check)', () => {
    for (const file of featureFiles) {
      const code = stripComments(read(file));
      expect(code, rel(file)).not.toMatch(/\{[^{}]*\b(setIncome|addCategory|updateCategory|removeCategory|setPlannedAmounts|addExpense|updateExpense|deleteExpense|deleteAllData)\b[^{}]*\}\s*=\s*(?:\w+\.)?actions\b/);
      expect(code, rel(file)).not.toMatch(/=\s*(?:\w+\.)?actions\.\w+\s*[;,)]/);
    }
  });
});

describe('no native controls, style props or style tooling', () => {
  const FORBIDDEN: [string, RegExp][] = [
    ['<button', /<button/],
    ['<input', /<input/],
    ['<select', /<select/],
    ['<textarea', /<textarea/],
    ['<table', /<table/],
    ['<dialog', /<dialog/],
    ['<a', /<a[\s>]/],
    ['createElement of a (React.createElement(\'a\'))', /createElement\(\s*['"]a['"]/],
    ['style=', /style=/],
    ['styled(', /styled\(/],
    ['.module.css', /\.module\.css/],
    ['@apply', /@apply/],
  ];

  it.each(FORBIDDEN)('no match for %s in any non-test file under src', (_label, pattern) => {
    for (const file of allFiles.filter((f) => !isTest(f) && /\.(tsx?|css|mdx?)$/.test(f))) {
      // The Next.js link mock in src/test renders an anchor on purpose.
      if (rel(file).startsWith('test/') && pattern.source.startsWith('createElement')) continue;
      const code = read(file);
      expect(pattern.test(code), `${rel(file)} contains ${pattern}`).toBe(false);
    }
  });

  it('the createElement rule sees both spellings', () => {
    const rule = FORBIDDEN.find(([label]) => label.startsWith('createElement'))?.[1];
    expect(rule?.test("createElement('a', { href: '/' })")).toBe(true);
    expect(rule?.test('React.createElement( "a", null)')).toBe(true);
    expect(rule?.test("createElement('abbr')")).toBe(false);
  });

  it('the rules do see markup (a sample with a native button matches)', () => {
    expect(FORBIDDEN.some(([, p]) => p.test('<button type="button">x</button>'))).toBe(true);
    expect(FORBIDDEN.some(([, p]) => p.test('<p style={{ color: "red" }}>x</p>'))).toBe(true);
  });
});

describe('css files', () => {
  it('no .css under src except app/globals.css', () => {
    expect(allFiles.filter((f) => f.endsWith('.css')).map(rel)).toEqual(['app/globals.css']);
  });

  it('globals.css is byte-identical to the scaffold commit (no new rules)', () => {
    // a06b838 is the only commit that ever touched the file, and main still has that version.
    const committed = execFileSync('git', ['show', 'a06b838:apps/web/src/app/globals.css'], {
      cwd: SRC,
      encoding: 'utf8',
    });
    expect(read(join(SRC, 'app', 'globals.css'))).toBe(committed);
  });
});

describe('className values', () => {
  const LAYOUT =
    /^(?:(?:sm|md|lg|xl):)?(?:flex(?:-[a-z0-9]+)?|inline-flex|grid(?:-[a-z0-9]+)*|gap(?:-[xy])?-[\w.]+|p[xytblr]?-[\w.]+|m[xytblr]?-[\w.]+|col-span-[\w-]+|max-w-\w+|w-full|items-[\w-]+|justify-[\w-]+|list-none)$/;
  const TYPOGRAPHY = /^(?:text-2xl|text-sm|font-semibold|text-text|text-text-muted)$/;
  const LIBRARY = /^(?:w-full|self-[\w-]+|justify-self-[\w-]+|(?:(?:sm|md|lg|xl):)?col-span-[\w-]+)$/;
  const TEXT_TAGS = new Set(['h1', 'h3', 'p']);

  function allowed(tag: string, cls: string): boolean {
    if (/^[A-Z]/.test(tag)) return LIBRARY.test(cls);
    if (LAYOUT.test(cls)) return true;
    return TEXT_TAGS.has(tag) && TYPOGRAPHY.test(cls);
  }

  function elementNameAt(code: string, at: number): string {
    const open = code.lastIndexOf('<', at);
    return /^<([A-Za-z][\w.]*)/.exec(code.slice(open))?.[1] ?? '';
  }

  it('every className is a literal (or a top-level string constant) made only of allowed classes', () => {
    let seen = 0;
    for (const file of codeFiles) {
      const code = stripComments(read(file));
      const constants = new Map<string, string>();
      for (const m of code.matchAll(/^const (\w+)\s*=\s*'([^']*)';/gm)) constants.set(m[1] ?? '', m[2] ?? '');
      for (const match of code.matchAll(/\bclassName\s*=\s*(?:"([^"]*)"|\{\s*(\w+)\s*\}|(\{[^}]*\}))/g)) {
        seen += 1;
        const at = match.index ?? 0;
        const where = `${rel(file)}:${lineOf(code, at)}`;
        let value = match[1];
        if (value === undefined && match[2] !== undefined) value = constants.get(match[2]);
        expect(value, `${where}: className must be a string literal or a top-level string constant`).toBeDefined();
        const tag = elementNameAt(code, at);
        for (const cls of (value ?? '').split(/\s+/).filter(Boolean)) {
          expect(allowed(tag, cls), `${where}: "${cls}" is not allowed on <${tag}>`).toBe(true);
        }
      }
      expect(code, rel(file)).not.toMatch(/\bclass=|\bclassName\s*=\s*\{\s*`|\bclsx\(|\bcx\(/);
    }
    // 51 `className=` attributes counted by grep over the non-test .tsx files.
    expect(seen).toBe(51);
  });

  it('the className classifier rejects what the conventions forbid', () => {
    expect(allowed('Button', 'self-start')).toBe(true);
    expect(allowed('Button', 'bg-red-500')).toBe(false);
    expect(allowed('Button', 'p-4')).toBe(false);
    expect(allowed('div', 'text-2xl')).toBe(false);
    expect(allowed('div', 'bg-red-500')).toBe(false);
    expect(allowed('div', 'self-start')).toBe(false);
    expect(allowed('p', 'text-text-muted')).toBe(true);
    expect(allowed('ul', 'grid-cols-1')).toBe(true);
    expect(allowed('ul', 'sm:grid-cols-2')).toBe(true);
    expect(allowed('li', 'rounded')).toBe(false);
  });
});

describe('money and dates', () => {
  const PATTERNS: [string, RegExp][] = [
    ['parseFloat', /parseFloat/],
    ['toFixed', /toFixed/],
    ['* 100', /\*\s*100\b/],
    ['/ 100', /\/\s*100\b/],
    ['Math.round', /Math\.round/],
    ['new Date(', /new Date\(/],
  ];

  it.each(PATTERNS)('no %s outside lib/clock.ts', (_label, pattern) => {
    for (const file of codeFiles) {
      if (rel(file) === 'lib/clock.ts') continue;
      expect(pattern.test(read(file)), `${rel(file)} contains ${pattern}`).toBe(false);
    }
  });
});

describe('blanket: no any or suppression comments', () => {
  it('no @ts-ignore, @ts-expect-error, @ts-nocheck or any in non-test files', () => {
    for (const file of codeFiles) {
      const raw = read(file);
      expect(raw, rel(file)).not.toMatch(/@ts-(ignore|expect-error|nocheck)/);
      expect(stripComments(raw), rel(file)).not.toMatch(/:\s*any\b|<any\b|\bas any\b|\bany\[\]|Array<any>|\bunknown as\b.*\bany\b/);
    }
  });
});
