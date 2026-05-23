'use client';

import {
  Banknote,
  Car,
  Circle,
  CreditCard,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  PiggyBank,
  Shirt,
  ShoppingCart,
  Users,
  Utensils,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { CategoryIconName } from '@/features/categories/labels';

const ICONS: Record<CategoryIconName, LucideIcon> = {
  Utensils,
  ShoppingCart,
  Car,
  Home,
  Zap,
  Wifi,
  GraduationCap,
  HeartPulse,
  Users,
  PiggyBank,
  Gamepad2,
  CreditCard,
  Shirt,
  Banknote,
  Gift,
  Circle,
};

export function CategoryIcon({
  name,
  className = 'h-4 w-4',
}: {
  name: string | null;
  className?: string;
}) {
  const Icon = name && name in ICONS ? ICONS[name as CategoryIconName] : Circle;
  return <Icon className={className} aria-hidden="true" />;
}
