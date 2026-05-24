'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import { useSettingsStore } from '@/core/config/settings-store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { OnboardingDialog } from '@/components/ui/onboarding-dialog';

type Account = { id: string; name: string };
type Props = { accounts: Account[] };

export function SettingsForm({ accounts }: Props) {
  const { currency, timezone, defaultAccountId, theme, setSettings } = useSettingsStore();
  const [timezones, setTimezones] = useState<string[]>([]);
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    if (typeof Intl !== 'undefined' && Intl.supportedValuesOf) {
      setTimezones(Intl.supportedValuesOf('timeZone'));
    }
  }, []);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Display</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Currency</Label>
            <Select
              value={currency}
              onChange={(e) =>
                setSettings({ currency: e.target.value as 'BDT' | 'USD' | 'EUR' | 'GBP' })
              }
            >
              <option value="BDT">BDT — Bangladeshi Taka</option>
              <option value="USD">USD — US Dollar</option>
              <option value="EUR">EUR — Euro</option>
              <option value="GBP">GBP — British Pound</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Timezone</Label>
            <Select
              value={timezone}
              onChange={(e) => setSettings({ timezone: e.target.value })}
            >
              <option value="">Browser default</option>
              {timezones.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Theme</Label>
            <Select
              value={theme}
              onChange={(e) =>
                setSettings({ theme: e.target.value as 'light' | 'dark' | 'system' })
              }
            >
              <option value="system">System default</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </Select>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Defaults</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1.5">
            <Label>Default account</Label>
            <Select
              value={defaultAccountId ?? ''}
              onChange={(e) => setSettings({ defaultAccountId: e.target.value })}
            >
              <option value="">None (use last used)</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Data</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-fg-muted">
            Replay the welcome tour or permanently delete a range of your transactions.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setTourOpen(true)}>
              <BookOpen className="h-4 w-4" />
              Show tour again
            </Button>
            <Button asChild variant="outline">
              <Link href="/account#danger-zone">
                Wipe transactions
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {tourOpen ? <OnboardingDialog open={tourOpen} onOpenChange={setTourOpen} /> : null}
    </div>
  );
}
