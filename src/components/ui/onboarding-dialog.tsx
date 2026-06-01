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
import { cn } from '@/core/lib/cn';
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
  const Visual = slide.Visual;
  const isLast = safeIndex === total - 1;

  function close() {
    onOpenChange(false);
    setIndex(0);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-xl">
        <div key={slide.id} className="space-y-4 duration-200 animate-in fade-in-0">
          <Visual />
          <DialogHeader>
            <DialogTitle className="text-xl">{slide.heading}</DialogTitle>
            <DialogDescription className="text-[15px] leading-relaxed">{slide.body}</DialogDescription>
          </DialogHeader>
          {slide.example ? (
            <div className="rounded-md border-l-2 border-accent bg-accent-soft/40 px-3 py-2 text-sm text-fg-muted">
              <span className="font-medium text-accent">Example: </span>
              {slide.example}
            </div>
          ) : null}
        </div>

        <div className="flex justify-center gap-1.5" role="tablist" aria-label="Tour progress">
          {ONBOARDING_SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-label={`Go to slide ${i + 1}`}
              aria-selected={i === safeIndex}
              onClick={() => setIndex(i)}
              className={cn(
                'h-1.5 rounded-full transition-all',
                i === safeIndex ? 'w-5 bg-accent' : 'w-1.5 bg-bg-elev-3 hover:bg-fg-subtle',
              )}
            />
          ))}
        </div>

        <DialogFooter className="flex-row items-center justify-between gap-3 sm:justify-between">
          <Button type="button" variant="link" onClick={close} className="px-0 text-fg-muted">
            {isLast ? 'Close' : 'Skip'}
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safeIndex === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
            >
              Back
            </Button>
            <Button type="button" size="sm" onClick={() => (isLast ? close() : setIndex((i) => i + 1))}>
              {isLast ? 'Finish' : 'Next'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
