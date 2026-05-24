'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createRecurringRule } from '@/features/recurring/actions';
import type { CreateRecurringRuleInput } from '@/features/recurring/dto';

type Props = {
  input: CreateRecurringRuleInput;
};

export function AcceptSuggestionButton({ input }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function onClick() {
    setErr(null);
    startTransition(async () => {
      try {
        await createRecurringRule(input);
        setDone(true);
        router.refresh();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Failed to create rule');
      }
    });
  }

  if (done) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-accent">
        <Check className="h-3.5 w-3.5" /> Rule created
      </span>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button type="button" size="sm" onClick={onClick} disabled={pending}>
        <Wand2 className="h-3.5 w-3.5" />
        {pending ? 'Creating…' : 'Create rule'}
      </Button>
      {err ? <p className="text-[10px] text-danger">{err}</p> : null}
    </div>
  );
}
