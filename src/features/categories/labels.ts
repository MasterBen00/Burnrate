import type { Category } from '@/core/domain/category';

export const CATEGORY_NATURE_LABELS: Record<Category['nature'], string> = {
  mandatory: 'Mandatory',
  discretionary: 'Discretionary',
  income: 'Income',
  transfer: 'Transfer',
};

export const CATEGORY_NATURE_CLASS: Record<Category['nature'], string> = {
  mandatory: 'text-foreground',
  discretionary: 'text-muted-foreground',
  income: 'text-positive',
  transfer: 'text-muted-foreground',
};

export const CATEGORY_COLOR_OPTIONS = [
  '#10b981',
  '#14b8a6',
  '#0ea5e9',
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
  '#f43f5e',
  '#f97316',
  '#f59e0b',
  '#84cc16',
  '#64748b',
  '#111827',
] as const;

export const CATEGORY_ICON_OPTIONS = [
  'Utensils',
  'ShoppingCart',
  'Car',
  'Home',
  'Zap',
  'Wifi',
  'GraduationCap',
  'HeartPulse',
  'Users',
  'PiggyBank',
  'Gamepad2',
  'CreditCard',
  'Shirt',
  'Banknote',
  'Gift',
  'Circle',
] as const;

export type CategoryIconName = (typeof CATEGORY_ICON_OPTIONS)[number];
