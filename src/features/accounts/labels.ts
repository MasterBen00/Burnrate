import type { Account } from '@/core/domain/account';

export const ACCOUNT_TYPE_LABELS: Record<Account['type'], string> = {
  cash: 'Cash',
  bank: 'Bank',
  card: 'Card',
  savings: 'Savings',
  emergency: 'Emergency fund',
  bkash: 'bKash',
  nagad: 'Nagad',
  digital_wallet: 'Digital wallet',
};
