import { LoginForm } from './LoginForm';

type LoginPageProps = {
  searchParams?: Promise<{ next?: string }>;
};

function safeCallbackURL(next?: string) {
  if (!next || !next.startsWith('/') || next.startsWith('//')) {
    return '/';
  }

  return next;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const callbackURL = safeCallbackURL(params?.next);

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center">
        <LoginForm callbackURL={callbackURL} />
      </div>
    </main>
  );
}
