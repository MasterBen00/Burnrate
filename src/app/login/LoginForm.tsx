'use client';

import { useState, type FormEvent } from 'react';
import { Mail, Chrome, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authClient } from '@/core/auth/client';

type LoginFormProps = {
  callbackURL: string;
};

export function LoginForm({ callbackURL }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<'magic' | 'google' | null>(null);

  async function submitMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStatus(null);
    setPending('magic');

    try {
      const result = await authClient.signIn.magicLink({
        email,
        callbackURL,
        newUserCallbackURL: callbackURL,
        errorCallbackURL: '/login',
      });

      if (result.error) {
        setError(result.error.message ?? 'Could not send the sign-in link.');
        return;
      }

      setStatus('Check your email for a Burnrate sign-in link.');
    } catch {
      setError('Could not send the sign-in link.');
    } finally {
      setPending(null);
    }
  }

  async function signInWithGoogle() {
    setError(null);
    setStatus(null);
    setPending('google');

    try {
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL,
        errorCallbackURL: '/login',
      });

      if (result.error) {
        setError(result.error.message ?? 'Could not start Google sign-in.');
        setPending(null);
      }
    } catch {
      setError('Could not start Google sign-in.');
      setPending(null);
    }
  }

  return (
    <div className="w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-card">
      <div className="mb-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-foreground text-background" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-accent" />
          </span>
          Burnrate
        </div>
        <h1 className="text-2xl font-semibold tracking-normal text-foreground">Sign in</h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Burnrate is a personal money tracker that turns your spending into
          AI-ready exports. Track expenses, monitor your runway, and keep
          your data yours.
        </p>
        <p className="text-xs leading-5 text-muted-foreground/80">
          Sign in with your email or Google account to continue.
        </p>
      </div>

      <form className="space-y-3" onSubmit={submitMagicLink}>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
          />
        </div>

        <Button type="submit" className="w-full" disabled={pending !== null}>
          {pending === 'magic' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
          Email me a link
        </Button>
      </form>

      <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>

      <Button type="button" variant="secondary" className="w-full" disabled={pending !== null} onClick={signInWithGoogle}>
        {pending === 'google' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Chrome className="h-4 w-4" />}
        Continue with Google
      </Button>

      {status ? <p className="mt-4 rounded-md border border-positive/30 bg-positive/10 px-3 py-2 text-sm text-positive">{status}</p> : null}
      {error ? <p className="mt-4 rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p> : null}
    </div>
  );
}
