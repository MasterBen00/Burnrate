import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_PREFIXES = [
  '/api/auth',
  '/api/health',
  '/api/mobile',
  '/api/cron',
  '/_next',
  '/icons',
  '/legal',
];

const PUBLIC_PATHS = new Set([
  '/',
  '/login',
  '/signup',
  '/favicon.ico',
  '/favicon.png',
  '/favicon.svg',
  '/manifest.webmanifest',
  '/sw.js',
  '/swe-worker-5c72df51bb1f6ee0.js',
]);

function hasSessionCookie(request: NextRequest) {
  return (
    request.cookies.has('better-auth.session_token') ||
    request.cookies.has('__Secure-better-auth.session_token')
  );
}

function isPublicPath(pathname: string) {
  if (PUBLIC_PATHS.has(pathname)) return true;
  return PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if ((pathname === '/login' || pathname === '/signup') && hasSessionCookie(request)) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  if (isPublicPath(pathname) || /\.[a-z0-9]+$/i.test(pathname)) {
    return NextResponse.next();
  }

  if (hasSessionCookie(request)) {
    return NextResponse.next();
  }

  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('next', `${pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
};
