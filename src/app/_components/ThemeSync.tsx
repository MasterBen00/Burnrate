'use client';

import { useEffect } from 'react';
import { useSettingsStore } from '@/core/config/settings-store';

export function ThemeSync() {
  const theme = useSettingsStore((s) => s.theme);

  useEffect(() => {
    const applyTheme = (t: string) => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (t === 'dark' || (t === 'system' && prefersDark)) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    };
    applyTheme(theme);
  }, [theme]);

  return null;
}
