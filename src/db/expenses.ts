import { isExpenseReadOnly, normalizeDescription, type DescriptionUsage } from '@/logic/expenses';
import { isValidAmount } from '@/logic/money';
import type { Expense } from '@/logic/types';

import { listClosures } from './months';
import { UserError, type Db } from './types';

const EXPENSE = 'SELECT id, description, amount, created_at AS createdAt FROM expenses';

/** Every expense, most recent first. */
export async function listExpenses(db: Db): Promise<Expense[]> {
  return db.getAllAsync<Expense>(`${EXPENSE} ORDER BY created_at DESC, id DESC`, []);
}

function requireFields(descriptionInput: string, amount: number): string {
  const description = normalizeDescription(descriptionInput);
  if (description === null) throw new UserError('Escribí en qué fue el gasto.');
  if (!isValidAmount(amount)) throw new UserError('El monto tiene que ser mayor que $ 0.');
  return description;
}

async function assertMonthOpen(db: Db, createdAt: number): Promise<void> {
  if (isExpenseReadOnly({ createdAt }, await listClosures(db))) {
    throw new UserError('Este mes está cerrado. Reabrilo desde el historial para hacer cambios.');
  }
}

/** Rule 12: an expense belongs to the day and month it is entered in, with or without a shift. */
export async function addExpense(db: Db, descriptionInput: string, amount: number, now: number): Promise<Expense> {
  const description = requireFields(descriptionInput, amount);
  await assertMonthOpen(db, now);
  const { lastInsertRowId } = await db.runAsync(
    'INSERT INTO expenses (description, amount, created_at) VALUES (?, ?, ?)',
    [description, amount, now],
  );
  return { id: lastInsertRowId, description, amount, createdAt: now };
}

async function requireEditableExpense(db: Db, id: number): Promise<Expense> {
  const expense = await db.getFirstAsync<Expense>(`${EXPENSE} WHERE id = ?`, [id]);
  if (!expense) throw new UserError('El gasto ya no existe.');
  await assertMonthOpen(db, expense.createdAt);
  return expense;
}

/** Editable while its month is not closed (its date never changes). */
export async function updateExpense(db: Db, id: number, descriptionInput: string, amount: number): Promise<void> {
  const description = requireFields(descriptionInput, amount);
  await requireEditableExpense(db, id);
  await db.runAsync('UPDATE expenses SET description = ?, amount = ? WHERE id = ?', [description, amount, id]);
}

export async function deleteExpense(db: Db, id: number): Promise<void> {
  await requireEditableExpense(db, id);
  await db.runAsync('DELETE FROM expenses WHERE id = ?', [id]);
}

/** One row per distinct description ever used, for autocomplete. */
export async function getDescriptionUsage(db: Db): Promise<DescriptionUsage[]> {
  return db.getAllAsync<DescriptionUsage>(
    'SELECT description, COUNT(*) AS count, MAX(created_at) AS lastUsedAt FROM expenses GROUP BY description',
    [],
  );
}
