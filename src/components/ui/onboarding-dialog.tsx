'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ONBOARDING_SLIDES } from './onboarding-slides';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function OnboardingDialog({ open, onOpenChange }: Props) {
  const [index, setIndex] = useState(0);
  const total = ONBOARDING_SLIDES.length;
  const safeIndex = Math.min(Math.max(0, index), total - 1);
  const slide = ONBOARDING_SLIDES[safeIndex]!;
  const Icon = slide.icon;
  const isLast = safeIndex === total - 1;

  function close() {
    onOpenChange(false);
    setIndex(0);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-lg">
        <div className="flex items-start gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
            <Icon className="h-6 w-6" aria-hidden />
          </div>
          <DialogHeader className="flex-1">
            <DialogTitle>{slide.heading}</DialogTitle>
            <DialogDescription>{slide.body}</DialogDescription>
          </DialogHeader>
        </div>

        <DialogFooter className="flex-row items-center justify-between gap-3 sm:justify-between">
          <Button type="button" variant="link" onClick={close} className="text-fg-muted">
            Skip
          </Button>
          <div className="flex items-center gap-3">
            <span className="text-xs text-fg-muted numeric">
              {safeIndex + 1} / {total}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safeIndex === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
            >
              Back
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => (isLast ? close() : setIndex((i) => i + 1))}
            >
              {isLast ? 'Finish' : 'Next'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
