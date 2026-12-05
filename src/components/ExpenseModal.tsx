import * as Haptics from 'expo-haptics';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';

import { Button } from '@/components/Button';
import { Fuel, Trash2 } from '@/components/icons';
import { addExpense, deleteExpense, getDescriptionUsage, updateExpense } from '@/db/expenses';
import { confirm, showError } from '@/lib/dialogs';
import { formatShortDate } from '@/logic/dates';
import { normalizeDescription, suggestDescriptions, type DescriptionUsage } from '@/logic/expenses';
import { formatAmountInput, formatMoney, parseAmount } from '@/logic/money';
import type { Expense } from '@/logic/types';
import { colors, fonts, fontSize, icon, radius, sizes, spacing, typography } from '@/theme';

/** `{ expense: null }` loads a new expense; `{ expense }` edits that one; `null` hides the dialog. */
export type ExpenseModalState = { expense: Expense | null } | null;

type Props = {
  state: ExpenseModalState;
  onClose: () => void;
  /** Called after saving or deleting, so the screen can reload. */
  onChanged?: () => void;
  /** Called after saving (not after deleting), e.g. to show the saved check. */
  onSaved?: () => void;
};

/** "Cargar gasto" dialog (SPEC §4.7), also used to edit or delete an expense. */
export function ExpenseModal({ state, onClose, onChanged, onSaved }: Props) {
  const db = useSQLiteContext();
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [usage, setUsage] = useState<DescriptionUsage[]>([]);
  const [busy, setBusy] = useState(false);
  const amountRef = useRef<TextInputInstance>(null);

  const visible = state !== null;
  const editing = state?.expense ?? null;

  useEffect(() => {
    if (!state) return;
    setDescription(state.expense?.description ?? '');
    setAmount(state.expense ? formatAmountInput(String(state.expense.amount)) : '');
    getDescriptionUsage(db).then(setUsage, () => setUsage([]));
  }, [state, db]);

  const clean = normalizeDescription(description);
  const value = parseAmount(amount);
  // Hide the suggestion once it was picked (or typed exactly).
  const suggestions = suggestDescriptions(description, usage).filter((s) => s !== clean);

  function pick(suggestion: string) {
    setDescription(suggestion);
    amountRef.current?.focus();
  }

  async function save() {
    if (!clean || value === null || busy) return;
    setBusy(true);
    try {
      if (editing) await updateExpense(db, editing.id, clean, value);
      else await addExpense(db, clean, value, Date.now());
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onChanged?.();
      onSaved?.();
      onClose();
    } catch (e) {
      showError('No se pudo guardar el gasto', e);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!editing) return;
    const ok = await confirm(
      '¿Borrás este gasto?',
      `${editing.description} · ${formatMoney(editing.amount)}`,
      'Borrar',
      { destructive: true, Icon: Trash2 },
    );
    if (!ok) return;
    try {
      await deleteExpense(db, editing.id);
      onChanged?.();
      onClose();
    } catch (e) {
      showError('No se pudo borrar el gasto', e);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Cancelar" />
        <View style={styles.dialog}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} bounces={false}>
            <View style={styles.titleRow}>
              <Fuel color={colors.accentText} size={icon.size} strokeWidth={icon.stroke} />
              <Text style={typography.title}>{editing ? 'Editar gasto' : 'Cargar gasto'}</Text>
            </View>
            {editing && <Text style={typography.bodyMuted}>{formatShortDate(editing.createdAt)}</Text>}

            <View style={styles.field}>
              <Text style={styles.label}>¿En qué?</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                onSubmitEditing={() => amountRef.current?.focus()}
                submitBehavior="submit"
                autoFocus
                autoCapitalize="sentences"
                autoCorrect={false}
                returnKeyType="next"
                placeholder="Ej: Nafta"
                placeholderTextColor={colors.placeholder}
                cursorColor={colors.accent}
                selectionColor={colors.accentSoft}
                style={styles.input}
                accessibilityLabel="En qué fue el gasto"
              />
              {suggestions.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => pick(s)}
                  accessibilityRole="button"
                  accessibilityLabel={`Usar ${s}`}
                  style={({ pressed }) => [styles.suggestion, pressed && styles.suggestionPressed]}
                >
                  <Text style={styles.suggestionText} numberOfLines={1}>
                    {s}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Monto</Text>
              <View style={styles.amountRow}>
                <Text style={styles.currency}>$</Text>
                <TextInput
                  ref={amountRef}
                  value={amount}
                  onChangeText={(t) => setAmount(formatAmountInput(t))}
                  onSubmitEditing={save}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  placeholder="0"
                  placeholderTextColor={colors.placeholder}
                  cursorColor={colors.accent}
                  selectionColor={colors.accentSoft}
                  style={styles.amountInput}
                  accessibilityLabel="Monto en pesos"
                />
              </View>
            </View>

            <View style={styles.buttons}>
              <Button label="Cancelar" variant="outline" onPress={onClose} style={styles.button} />
              <Button
                label="Guardar"
                onPress={save}
                disabled={!clean || value === null || busy}
                style={styles.button}
              />
            </View>
            {editing && <Button label="Borrar gasto" Icon={Trash2} variant="danger" onPress={remove} />}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.screen,
    backgroundColor: colors.overlay,
  },
  dialog: {
    maxHeight: '100%',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  field: {
    gap: spacing.sm,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  input: {
    minHeight: sizes.button,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing.lg,
    fontFamily: fonts.medium,
    fontSize: fontSize.bodyLarge,
    color: colors.text,
  },
  suggestion: {
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
  },
  suggestionPressed: {
    backgroundColor: colors.border,
  },
  suggestionText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.text,
  },
  amountRow: {
    minHeight: sizes.button,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  currency: {
    fontFamily: fonts.numberBold,
    fontSize: fontSize.number,
    color: colors.textMuted,
  },
  amountInput: {
    flex: 1,
    paddingVertical: spacing.sm,
    fontFamily: fonts.numberBold,
    fontSize: fontSize.number,
    color: colors.text,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
});
