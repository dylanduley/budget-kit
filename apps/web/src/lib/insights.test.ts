import { describe, expect, it } from 'vitest';

import { BOOK, SCENARIO } from '@/test/fixtures';

import {
  availableTone,
  dailyAllowanceCents,
  daysLeftInMonth,
  expensesCsv,
  lastMonthSpending,
  plainAmount,
} from './insights';

describe('insights', () => {
  it('daysLeftInMonth counts today and is null outside the month', () => {
    expect(daysLeftInMonth('2026-11', '2026-11-14')).toBe(17);
    expect(daysLeftInMonth('2026-11', '2026-11-30')).toBe(1);
    expect(daysLeftInMonth('2026-10', '2026-11-14')).toBeNull();
  });

  it('dailyAllowanceCents rounds down and is 0 when nothing is left', () => {
    expect(dailyAllowanceCents(1000, 3)).toBe(333);
    expect(dailyAllowanceCents(-5, 3)).toBe(0);
    expect(dailyAllowanceCents(100, 0)).toBe(0);
  });

  it('availableTone', () => {
    expect(availableTone(100, 150)).toBe('negative');
    expect(availableTone(100, 100)).toBe('zero');
    expect(availableTone(1000, 950)).toBe('warning');
    expect(availableTone(1000, 100)).toBe('positive');
    expect(availableTone(0, 0)).toBe('zero');
  });

  it('plainAmount', () => {
    expect(plainAmount(150000)).toBe('1500.00');
    expect(plainAmount(5)).toBe('0.05');
    expect(plainAmount(-1235)).toBe('-12.35');
  });

  it('expensesCsv quotes cells that need it', () => {
    const csv = expensesCsv({ ...SCENARIO, expenses: [{ id: 'x', categoryId: 'suggested-rent', amountCents: 100, note: 'a, "b"', date: '2026-11-02' }] });
    expect(csv).toBe('Date,Category,Note,Amount\r\n2026-11-02,Rent,"a, ""b""",1.00\r\n');
  });

  it('lastMonthSpending reads the latest earlier month', () => {
    const last = lastMonthSpending(BOOK, '2026-11');
    expect(last?.month).toBe('2026-10');
    expect(last?.byCategory.get('suggested-groceries')).toBe(199482);
    expect(lastMonthSpending(BOOK, '2026-10')).toBeNull();
  });
});
