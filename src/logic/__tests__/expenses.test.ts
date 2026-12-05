import {
  expensesOfMonth,
  expensesTotal,
  isExpenseReadOnly,
  monthExpensesLabel,
  monthNet,
  monthNetLabel,
  normalizeDescription,
  suggestDescriptions,
} from '../expenses';
import { at } from '../testing';
import type { Expense } from '../types';

const NOV = { year: 2026, month: 11 };
const OCT = { year: 2026, month: 10 };

const expense = (id: number, createdAt: number, amount = 8000, description = 'Nafta'): Expense => ({
  id,
  description,
  amount,
  createdAt,
});

describe('normalizeDescription', () => {
  it('trims and rejects blank text', () => {
    expect(normalizeDescription('  Nafta ')).toBe('Nafta');
    expect(normalizeDescription('   ')).toBeNull();
  });
});

describe('expensesOfMonth', () => {
  it('keeps only the month the expense was entered in, most recent first', () => {
    const list = [
      expense(1, at(2026, 10, 31, 23, 59)),
      expense(2, at(2026, 11, 1, 0, 0)),
      expense(3, at(2026, 11, 20, 18, 0)),
      expense(4, at(2026, 12, 1, 0, 0)),
    ];
    expect(expensesOfMonth(list, NOV).map((e) => e.id)).toEqual([3, 2]);
    expect(expensesOfMonth(list, OCT).map((e) => e.id)).toEqual([1]);
  });
});

describe('totals', () => {
  it('adds up the expenses and subtracts them from what was earned', () => {
    const total = expensesTotal([expense(1, 0, 8000), expense(2, 0, 16000)]);
    expect(total).toBe(24000);
    expect(monthNet(186000, total)).toBe(162000);
  });

  it('is zero without expenses and can go negative', () => {
    expect(expensesTotal([])).toBe(0);
    expect(monthNet(5000, 8000)).toBe(-3000);
  });
});

describe('monthExpensesLabel', () => {
  it('names the month in lowercase with the total', () => {
    expect(monthExpensesLabel({ year: 2026, month: 12 }, 16000)).toBe('Gastos de diciembre: $ 16.000');
  });
});

describe('monthNetLabel', () => {
  it('shows the expenses and what is left', () => {
    expect(monthNetLabel(117000, 24000)).toBe('Gastos $ 24.000 · Te quedan $ 93.000');
    expect(monthNetLabel(5000, 8000)).toBe('Gastos $ 8.000 · Te quedan -$ 3.000');
  });
});

describe('isExpenseReadOnly', () => {
  it('is read-only only when its month is closed', () => {
    const e = expense(1, at(2026, 10, 15, 12, 0));
    expect(isExpenseReadOnly(e, [])).toBe(false);
    expect(isExpenseReadOnly(e, [NOV])).toBe(false);
    expect(isExpenseReadOnly(e, [OCT])).toBe(true);
  });
});

describe('suggestDescriptions', () => {
  const usage = [
    { description: 'Nafta', count: 5, lastUsedAt: 2 },
    { description: 'nafta', count: 1, lastUsedAt: 3 },
    { description: 'Gomería', count: 1, lastUsedAt: 1 },
  ];

  it('works like the address autocomplete: merged spellings, most used first', () => {
    expect(suggestDescriptions('na', usage)).toEqual(['Nafta']);
    expect(suggestDescriptions('gome', usage)).toEqual(['Gomería']);
  });

  it('needs 2 characters', () => {
    expect(suggestDescriptions('n', usage)).toEqual([]);
  });
});
