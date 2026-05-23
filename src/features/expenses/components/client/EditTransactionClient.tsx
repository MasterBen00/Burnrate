'use client';

import {
  QuickAddForm,
  type QuickAddAccount,
  type QuickAddCategory,
  type QuickAddRecurringRule,
  type EditInitialValues,
} from './QuickAddForm';

type Props = {
  transactionId: string;
  accounts: QuickAddAccount[];
  categories: QuickAddCategory[];
  initialValues: EditInitialValues;
  recurringRules: QuickAddRecurringRule[];
  userId: string;
};

export function EditTransactionClient({ transactionId, accounts, categories, initialValues, recurringRules, userId }: Props) {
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
    />
  );
}
