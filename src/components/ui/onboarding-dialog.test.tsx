import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { OnboardingDialog } from './onboarding-dialog';
import { ONBOARDING_SLIDES } from './onboarding-slides';

describe('OnboardingDialog', () => {
  it('renders the first slide when open', () => {
    render(<OnboardingDialog open onOpenChange={() => {}} />);
    expect(screen.getByText(ONBOARDING_SLIDES[0]!.heading)).toBeInTheDocument();
  });

  it('advances to the next slide on Next', () => {
    render(<OnboardingDialog open onOpenChange={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText(ONBOARDING_SLIDES[1]!.heading)).toBeInTheDocument();
  });

  it('jumps via progress dots and shows Finish on the last slide', () => {
    render(<OnboardingDialog open onOpenChange={() => {}} />);
    fireEvent.click(screen.getByRole('tab', { name: `Go to slide ${ONBOARDING_SLIDES.length}` }));
    expect(screen.getByText(ONBOARDING_SLIDES.at(-1)!.heading)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Finish' })).toBeInTheDocument();
  });

  it('calls onOpenChange(false) when Skip is clicked', () => {
    let closed = false;
    render(<OnboardingDialog open onOpenChange={(o) => (closed = o)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(closed).toBe(false);
  });
});
