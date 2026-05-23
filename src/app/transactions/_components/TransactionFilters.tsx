'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Route } from 'next';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/core/lib/cn';
import type { Tag } from '@/core/domain/tag';

type Account = { id: string; name: string };
type Category = { id: string; name: string; depth: number };

type Props = {
  accounts: Account[];
  categories: Category[];
  availableTags: Tag[];
  current: {
    from: string;
    to: string;
    accountId: string;
    categoryId: string;
    kind: string;
    q: string;
    tagIds: string[];
  };
};

export function TransactionFilters({ accounts, categories, availableTags, current }: Props) {
  const router = useRouter();
  const [from, setFrom] = useState(current.from);
  const [to, setTo] = useState(current.to);
  const [accountId, setAccountId] = useState(current.accountId);
  const [categoryId, setCategoryId] = useState(current.categoryId);
  const [kind, setKind] = useState(current.kind);
  const [q, setQ] = useState(current.q);
  const [tagIds, setTagIds] = useState<string[]>(current.tagIds);

  function toggleTag(id: string) {
    setTagIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (accountId) params.set('accountId', accountId);
    if (categoryId) params.set('categoryId', categoryId);
    if (kind) params.set('kind', kind);
    if (q) params.set('q', q);
    if (tagIds.length > 0) params.set('tagIds', tagIds.join(','));
    params.set('page', '1');
    router.push(('/transactions?' + params.toString()) as Route);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-card">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label>From</Label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-36" />
        </div>
        <div className="space-y-1">
          <Label>To</Label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-36" />
        </div>
        <div className="space-y-1">
          <Label>Account</Label>
          <Select value={accountId} onChange={(e) => setAccountId(e.target.value)} className="w-36">
            <option value="">All accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </Select>
        </div>
        {kind !== 'transfer' && (
          <div className="space-y-1">
            <Label>Category</Label>
            <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-36">
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.depth === 1 ? '    ' : ''}{c.name}
                </option>
              ))}
            </Select>
          </div>
        )}
        <div className="space-y-1">
          <Label>Type</Label>
          <Select value={kind} onChange={(e) => setKind(e.target.value)} className="w-32">
            <option value="">All types</option>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
            <option value="transfer">Transfer</option>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Search</Label>
          <Input type="text" placeholder="Search notes..." value={q} onChange={(e) => setQ(e.target.value)} className="w-40" />
        </div>
        <Button type="submit">Apply</Button>
      </div>

      {availableTags.length > 0 ? (
        <div className="space-y-1.5">
          <Label className="text-xs">
            Tags{tagIds.length > 0 ? <span className="ml-1 text-fg-muted">(must have all selected)</span> : null}
          </Label>
          <div className="flex flex-wrap gap-1.5">
            {availableTags.map((tag) => {
              const active = tagIds.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition-colors',
                    active
                      ? 'bg-foreground text-background'
                      : 'bg-bg-elev-2 text-fg-muted hover:bg-bg-elev-3 hover:text-foreground',
                  )}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: tag.color ?? '#94a3b8' }}
                    aria-hidden
                  />
                  {tag.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </form>
  );
}
