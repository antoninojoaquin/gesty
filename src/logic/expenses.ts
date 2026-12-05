/** Expenses: fuel and similar costs (SPEC rule 12, §4.5 and §4.7). */
import { monthName } from './dates';
import { formatMoney } from './money';
import { isMonthClosed, sameMonth } from './months';
import { monthKeyOf } from './shifts';
import { suggestAddresses, type AddressSuggestion, type AddressUsage } from './suggestions';
import type { Expense, MonthKey } from './types';

/** Descriptions are stored trimmed. Returns null when nothing is left. */
export function normalizeDescription(input: string): string | null {
  const trimmed = input.trim();
  return trimmed === '' ? null : trimmed;
}

/** An expense belongs to the local month it was entered in. */
export function expenseMonth(expense: Pick<Expense, 'createdAt'>): MonthKey {
  return monthKeyOf(expense.createdAt);
}

/** This month's expenses, most recent first. */
export function expensesOfMonth(expenses: readonly Expense[], key: MonthKey): Expense[] {
  return expenses
    .filter((e) => sameMonth(expenseMonth(e), key))
    .sort((a, b) => b.createdAt - a.createdAt || b.id - a.id);
}

export function expensesTotal(expenses: readonly Pick<Expense, 'amount'>[]): number {
  return expenses.reduce((sum, e) => sum + e.amount, 0);
}

/** "Te quedan": what was earned in the month minus its expenses. Can be negative. */
export function monthNet(earned: number, expensesSum: number): number {
  return earned - expensesSum;
}

/** Home screen line under "Cargar gasto": `"Gastos de diciembre: $ 16.000"`. */
export function monthExpensesLabel(key: MonthKey, total: number): string {
  return `Gastos de ${monthName(key.month).toLowerCase()}: ${formatMoney(total)}`;
}

/** History line under the month totals: `"Gastos $ 24.000 · Te quedan $ 93.000"`. */
export function monthNetLabel(earned: number, spent: number): string {
  return `Gastos ${formatMoney(spent)} · Te quedan ${formatMoney(monthNet(earned, spent))}`;
}

/** Expenses of a closed month are read-only, like its shifts. */
export function isExpenseReadOnly(expense: Pick<Expense, 'createdAt'>, closures: readonly MonthKey[]): boolean {
  return isMonthClosed(expenseMonth(expense), closures);
}

/** One row per distinct description, aggregated by the database. */
export type DescriptionUsage = { description: string; count: number; lastUsedAt: number };

/** Same behavior as the address autocomplete: from 2 characters, up to 3, most used first. */
export function suggestDescriptions(query: string, usage: readonly DescriptionUsage[]): string[] {
  const asAddresses: AddressUsage[] = usage.map((u) => ({ address: u.description, count: u.count, lastUsedAt: u.lastUsedAt }));
  return suggestAddresses(query, asAddresses).map((s: AddressSuggestion) => s.address);
}
