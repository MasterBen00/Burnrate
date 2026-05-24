import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { z } from 'zod';

export const SettingsSchema = z.object({
  currency: z.enum(['BDT', 'USD', 'EUR', 'GBP']).default('BDT'),
  timezone: z.string().default(''),
  defaultAccountId: z.string().default(''),
  theme: z.enum(['light', 'dark', 'system']).default('system'),
  hasSeenOnboarding: z.boolean().default(false),
});

export type Settings = z.infer<typeof SettingsSchema>;

type SettingsStore = Settings & {
  setSettings: (patch: Partial<Settings>) => void;
  setHasSeenOnboarding: (value: boolean) => void;
};

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...SettingsSchema.parse({}), // use all defaults
      setSettings: (patch) => set((s) => ({ ...s, ...patch })),
      setHasSeenOnboarding: (value) => set((s) => ({ ...s, hasSeenOnboarding: value })),
    }),
    { name: 'burnrate-settings' },
  ),
);
