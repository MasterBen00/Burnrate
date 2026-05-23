'use client';

import {
  QuickAddForm,
  type QuickAddAccount,
  type QuickAddCategory,
  type QuickAddRecurringRule,
  type EditInitialValues,
} from './QuickAddForm';
import type { Tag } from '@/core/domain/tag';

type Props = {
  transactionId: string;
  accounts: QuickAddAccount[];
  categories: QuickAddCategory[];
  initialValues: EditInitialValues;
  recurringRules: QuickAddRecurringRule[];
  userId: string;
  availableTags?: Tag[];
  initialTagIds?: string[];
};

export function EditTransactionClient({
  transactionId,
  accounts,
  categories,
  initialValues,
  recurringRules,
  userId,
  availableTags,
  initialTagIds,
}: Props) {
  return (
    <QuickAddForm
      accounts={accounts}
      categories={categories}
      defaultAccountId={initialValues.accountId}
      defaultCategoryId={initialValues.categoryId}
      initialDate={initialValues.date}
      mode="edit"
      transactionId={transactionId}
      editInitialValues={initialValues}
      recurringRules={recurringRules}
      userId={userId}
      availableTags={availableTags}
      initialTagIds={initialTagIds}
    />
  );
}
