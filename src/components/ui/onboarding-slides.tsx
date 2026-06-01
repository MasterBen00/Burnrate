import type { ComponentType } from 'react';
import {
  AccountsVisual,
  CategoriesVisual,
  PrivacyVisual,
  QuickAddVisual,
  RunwayVisual,
  ToolkitVisual,
  WelcomeVisual,
} from './onboarding-visuals';

export type OnboardingSlide = {
  id: string;
  heading: string;
  body: string;
  example?: string;
  Visual: ComponentType;
};

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    id: 'welcome',
    heading: 'Welcome to Burnrate',
    body: 'Burnrate helps you see where your money goes and how long it will last — survival budgeting, not bookkeeping. No bank logins, no spreadsheets. You stay in control.',
    Visual: WelcomeVisual,
  },
  {
    id: 'accounts',
    heading: 'Tell Burnrate where your money lives',
    body: 'Start by adding the places your money sits — cash, your bank, mobile wallets like bKash or Nagad. Your balances and runway are built from these.',
    Visual: AccountsVisual,
  },
  {
    id: 'log',
    heading: 'Logging a spend takes seconds',
    body: 'Open Quick Add, choose expense, income, or transfer, type the amount, and save. That is the whole habit — a few seconds a day keeps everything current.',
    example: 'an expense of BDT 574 for lunch, added instantly.',
    Visual: QuickAddVisual,
  },
  {
    id: 'categories',
    heading: 'Sort spending into needs vs wants',
    body: 'Give each spend a category, and mark whether it is mandatory (rent, groceries) or discretionary (eating out, shopping). That split is how Burnrate separates essential spending from the kind you could cut.',
    Visual: CategoriesVisual,
  },
  {
    id: 'runway',
    heading: 'See your runway, not just your balance',
    body: 'Burn rate is how fast money leaves your accounts. Runway is how many days that pace can last. Burnrate works out both live from your transactions — no math, no upkeep.',
    example: 'BDT 60,000 saved and spending ~BDT 2,000/day is about 30 days of runway.',
    Visual: RunwayVisual,
  },
  {
    id: 'toolkit',
    heading: 'Your full toolkit, when you are ready',
    body: 'Go further whenever you like: set savings goals, cap categories with budgets, automate recurring bills and subscriptions, label spends with tags, project your balance forward — and even get an optional weekly digest by email.',
    Visual: ToolkitVisual,
  },
  {
    id: 'privacy',
    heading: 'Bring your own AI — and your data is yours',
    body: 'Burnrate has no built-in AI. Instead, export a clean Markdown or JSON snapshot and paste it into Claude, ChatGPT, or any model for instant analysis. Export or delete all of your data anytime — nothing is analyzed on our servers.',
    Visual: PrivacyVisual,
  },
];
