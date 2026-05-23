import { Plus, Wallet, TrendingUp, Sparkles, Shield } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type OnboardingSlide = {
  icon: LucideIcon;
  heading: string;
  body: string;
};

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    icon: Plus,
    heading: 'Log an expense in five seconds',
    body: 'Pick the kind (expense, income, transfer), enter the amount, and save. Your spending stays current without spreadsheets.',
  },
  {
    icon: Wallet,
    heading: 'Tell Burnrate where money lives',
    body: 'Define your cash, bank, and card accounts. Sort spending into mandatory and discretionary categories so the dashboard knows what is essential.',
  },
  {
    icon: TrendingUp,
    heading: 'See your runway, not just your balance',
    body: 'Burnrate computes daily burn, monthly burn, runway months, and savings rate from your transactions — live, no manual maintenance.',
  },
  {
    icon: Sparkles,
    heading: 'Bring your own AI',
    body: 'Generate a Markdown or JSON snapshot of your spending. Paste it into Claude or ChatGPT for instant analysis. No in-app AI, ever.',
  },
  {
    icon: Shield,
    heading: 'Your data is yours',
    body: 'Export everything anytime. Wipe a date range or delete the whole account. We do not share your data and we do not analyze it on the server.',
  },
];
