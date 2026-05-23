'use client';

import { useEffect, useState } from 'react';
import { OnboardingDialog } from '@/components/ui/onboarding-dialog';
import { useSettingsStore } from '@/core/config/settings-store';

export function OnboardingProvider() {
  const hasSeen = useSettingsStore((s) => s.hasSeenOnboarding);
  const setHasSeen = useSettingsStore((s) => s.setHasSeenOnboarding);
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!hasSeen) {
      const id = setTimeout(() => setOpen(true), 0);
      return () => clearTimeout(id);
    }
  }, [hydrated, hasSeen]);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setHasSeen(true);
  }

  return <OnboardingDialog open={open} onOpenChange={handleOpenChange} />;
}
