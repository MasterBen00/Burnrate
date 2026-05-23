import * as React from 'react';
import * as LabelPrimitive from '@radix-ui/react-label';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/core/lib/cn';

const labelVariants = cva(
  'text-xs font-medium uppercase leading-none tracking-[0.1em] text-fg-muted peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
  {
    variants: {
      variant: {
        default: '',
        eyebrow: 'text-[10px] uppercase tracking-[0.1em] text-fg-muted',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

type LabelProps = React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> &
  VariantProps<typeof labelVariants>;

export const Label = React.forwardRef<React.ElementRef<typeof LabelPrimitive.Root>, LabelProps>(
  ({ className, variant, ...props }, ref) => (
    <LabelPrimitive.Root ref={ref} className={cn(labelVariants({ variant, className }))} {...props} />
  ),
);
Label.displayName = 'Label';
