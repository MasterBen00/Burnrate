# Next.js From Scratch To Professional

**Audience:** You know Vue 2 and browser SPAs, but you want to learn Next.js seriously enough to build, debug, deploy, and maintain production apps.

**Version mindset:** This guide is written for modern Next.js with the **App Router**, which is what Burnrate uses. Burnrate currently uses Next 15.x and React 19.x.

**Goal:** Teach the mental model, features, rules, and professional habits you need. This is not just syntax. It explains how Next.js thinks.

---

## Table Of Contents

1. What Next.js Is
2. Why Next.js Exists
3. Vue SPA vs Next.js
4. Project Structure
5. Routing With The App Router
6. Layouts
7. Pages
8. Dynamic Routes
9. Route Groups
10. Loading, Error, Not Found, and Template Files
11. Server Components
12. Client Components
13. Server Actions
14. Route Handlers
15. Rendering Modes
16. Caching and Revalidation
17. Data Fetching
18. Forms and Mutations
19. Navigation
20. Metadata and SEO
21. Images, Fonts, and Static Assets
22. CSS and Styling
23. API Design In Next.js
24. Authentication and Authorization
25. Middleware
26. Environment Variables
27. TypeScript In Next.js
28. Performance
29. Bundle Splitting
30. Streaming and Suspense
31. Error Handling
32. Security Rules
33. Testing
34. Deployment
35. Debugging
36. Professional Next.js Rules
37. Common Mistakes
38. Learning Path
39. Full Request Lifecycle
40. App Router File Conventions Deep Reference
41. Route Segment Config
42. Params, Search Params, URL State, and Type Safety
43. Parallel Routes and Intercepting Routes
44. React Server Components Payload and Module Graphs
45. Directives: `use client`, `use server`, and `use cache`
46. Caching Deep Dive For Next 15
47. Mutation Patterns With React 19
48. Cookies, Headers, Draft Mode, and Request-Time APIs
49. Node Runtime vs Edge Runtime
50. Providers, Context, and Third-Party Packages
51. Advanced Data Architecture
52. SEO and Metadata Deep Dive
53. Static Assets, Images, Fonts, and Scripts Deep Dive
54. Observability and Instrumentation
55. Accessibility and UX Rules
56. Production Readiness Checklist
57. Hands-On Feature Walkthrough
58. Professional Decision Trees
59. Official References
60. Glossary

---

## 1. What Next.js Is

Next.js is a React framework.

React by itself is a UI library. It gives you components and rendering, but it does not fully solve:

- routing
- server rendering
- API routes
- deployment conventions
- caching
- code splitting
- image optimization
- metadata/SEO
- full-stack data flow
- server/client boundaries

Next.js adds those application-level features.

Think of it like this:

```txt
React = component rendering library
Next.js = full application framework built around React
```

Vue comparison:

```txt
Vue 2 = component library/framework
Vue Router = routing
Vuex = state management
Nuxt = full-stack/server-rendered Vue framework

React = component library
Next.js = closest equivalent to Nuxt, but for React
```

---

## 2. Why Next.js Exists

A pure SPA has a simple model:

```txt
Browser downloads JS
JS renders app
App fetches data
User sees final UI
```

This works, but has tradeoffs:

- initial load can be slow
- SEO can be weak
- users wait for JS before seeing content
- backend/API layer must be built separately
- client bundle can become huge
- secrets cannot live in browser code

Next.js solves this by letting parts of your app run on the server and parts run in the browser.

Modern Next.js is built around a hybrid model:

```txt
Server renders what can be rendered on the server.
Browser hydrates only what needs interactivity.
Server actions and route handlers handle backend work.
```

The pro mindset:

> Do not make everything client-side by default. Put code where it belongs.

---

## 3. Vue SPA vs Next.js

### Vue 2 SPA Mental Model

```txt
index.html
  -> load JS bundle
  -> new Vue(...)
  -> Vue Router matches route
  -> route component mounts
  -> component calls API
  -> data goes into component/store
  -> UI updates
```

### Next.js App Router Mental Model

```txt
request /dashboard
  -> Next runs server components
  -> server components load data
  -> Next streams HTML/RSC payload
  -> browser displays page
  -> client components hydrate where needed
```

### Key Difference

In Vue SPA:

```txt
Browser is the default runtime.
```

In Next App Router:

```txt
Server is the default runtime.
Browser is opt-in with 'use client'.
```

That one rule explains a lot.

### React Fundamentals You Need Before Next.js

Next.js is a React framework, so you need a small but solid React base. You do not need to master every React pattern before using Next.js, but you must understand how React components think.

If Vue 2 templates feel like this:

```vue
<template>
  <button @click="count++">
    Count: {{ count }}
  </button>
</template>
```

React JSX feels like this:

```tsx
'use client';

import { useState } from 'react';

export function Counter() {
  const [count, setCount] = useState(0);

  return (
    <button onClick={() => setCount(count + 1)}>
      Count: {count}
    </button>
  );
}
```

Important differences:

- JSX is JavaScript syntax, not a separate template language.
- Events use camelCase, such as `onClick`, `onSubmit`, and `onChange`.
- Dynamic values go inside `{}`.
- CSS classes use `className`, not `class`.
- Component state is changed through setter functions, not direct mutation.

#### Components

A React component is usually a function:

```tsx
type AccountBadgeProps = {
  name: string;
  balance: number;
};

export function AccountBadge({ name, balance }: AccountBadgeProps) {
  return (
    <div>
      <strong>{name}</strong>
      <span>{balance}</span>
    </div>
  );
}
```

Vue comparison:

```txt
Vue single-file component = template + script + style
React component = function returning JSX, usually styled by CSS/classes
```

In Next.js, this component is a Server Component unless the file starts with `'use client'`.

#### Props

Props are inputs from parent to child:

```tsx
function DashboardPage() {
  return <AccountBadge name="Cash" balance={1200} />;
}
```

Professional rule:

> Keep props serializable when passing from Server Components into Client Components.

Good props:

```txt
string
number
boolean
plain object
array
null
```

Risky or invalid props across the server/client boundary:

```txt
class instances
functions
database clients
Date objects unless intentionally serialized
complex objects with methods
```

#### Children and Composition

React uses `children` for slot-like composition:

```tsx
type PanelProps = {
  title: string;
  children: React.ReactNode;
};

export function Panel({ title, children }: PanelProps) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
```

Usage:

```tsx
<Panel title="Accounts">
  <AccountList />
</Panel>
```

Vue comparison:

```txt
Vue <slot> ~= React children
named slots ~= explicit props containing React nodes
```

#### State

Client-side state uses hooks:

```tsx
'use client';

import { useState } from 'react';

export function Toggle() {
  const [open, setOpen] = useState(false);

  return (
    <button onClick={() => setOpen((value) => !value)}>
      {open ? 'Open' : 'Closed'}
    </button>
  );
}
```

State means:

- the value belongs to this component instance
- changing it re-renders the component
- it only works in Client Components

Do not put `'use client'` on a whole page just because one button needs state. Extract the button into a small Client Component.

#### Effects

`useEffect` runs after rendering in the browser:

```tsx
'use client';

import { useEffect, useState } from 'react';

export function WindowWidth() {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    function updateWidth() {
      setWidth(window.innerWidth);
    }

    updateWidth();
    window.addEventListener('resize', updateWidth);

    return () => {
      window.removeEventListener('resize', updateWidth);
    };
  }, []);

  return <span>{width}</span>;
}
```

Vue comparison:

```txt
mounted() ~= useEffect(..., [])
beforeDestroy() cleanup ~= return function from useEffect
watch ~= useEffect with dependencies, or derived render logic
computed ~= plain derived variables or useMemo for expensive calculations
```

Professional rule:

> Do not use `useEffect` to fetch data that could be fetched in a Server Component.

Use effects for browser-only work:

- subscriptions
- timers
- focus management
- reading `window`
- integrating browser-only libraries

#### Controlled Forms

In React, a controlled input stores its value in state:

```tsx
'use client';

import { useState } from 'react';

export function NameForm() {
  const [name, setName] = useState('');

  return (
    <input
      value={name}
      onChange={(event) => setName(event.target.value)}
    />
  );
}
```

In professional Next apps, many forms are handled by:

- native HTML form submission to a Server Action
- React Hook Form for complex client-side forms
- Zod for validation

Burnrate uses React Hook Form and Zod for form-heavy features.

#### Rendering Is Re-running Functions

When state or props change, React re-runs the component function:

```tsx
function Total({ income, expenses }: { income: number; expenses: number }) {
  const remaining = income - expenses;
  return <span>{remaining}</span>;
}
```

That means:

- do not mutate props
- do not perform side effects during render
- derive values during render when possible
- use effects only for syncing with external systems

#### Lists and Keys

React needs stable keys for lists:

```tsx
{transactions.map((transaction) => (
  <TransactionRow key={transaction.id} transaction={transaction} />
))}
```

Bad key:

```tsx
{transactions.map((transaction, index) => (
  <TransactionRow key={index} transaction={transaction} />
))}
```

Index keys can cause wrong state to stick to the wrong row after reorder/delete.

#### Conditional Rendering

React uses normal JavaScript:

```tsx
{isLoading ? <Spinner /> : <Dashboard />}

{error ? <ErrorMessage error={error} /> : null}

{transactions.length === 0 && <EmptyState />}
```

#### Event Handling

```tsx
function SaveButton() {
  function handleClick() {
    console.log('save');
  }

  return <button onClick={handleClick}>Save</button>;
}
```

Do not call the function while rendering:

```tsx
// Wrong
<button onClick={handleClick()}>Save</button>

// Right
<button onClick={handleClick}>Save</button>
```

#### The React Skills You Actually Need For Next.js

Focus on:

- JSX
- function components
- props
- children
- `useState`
- `useEffect`
- controlled inputs
- list keys
- event handlers
- component composition
- server/client boundaries

You can postpone:

- advanced context patterns
- custom hooks everywhere
- reducers for every form
- global state for everything
- memoization until there is a measured problem

---

## 4. Project Structure

A typical App Router project:

```txt
src/
  app/
    layout.tsx
    page.tsx
    dashboard/
      page.tsx
    api/
      health/
        route.ts
  components/
  lib/
  features/
  styles/
public/
next.config.ts
package.json
tsconfig.json
```

### Important Root Files

#### `package.json`

Defines scripts and dependencies.

Common scripts:

```bash
npm run dev
npm run build
npm run start
npm run lint
```

#### `next.config.ts`

Next.js configuration.

Examples:

- image domains
- experimental features
- redirects
- rewrites
- server external packages
- PWA plugin wrapping

#### `tsconfig.json`

TypeScript configuration.

Usually includes path aliases like:

```json
"paths": {
  "@/*": ["./src/*"]
}
```

#### `public/`

Static files served from root.

Example:

```txt
public/favicon.png -> /favicon.png
public/icons/icon-192.png -> /icons/icon-192.png
```

---

## 5. Routing With The App Router

Next.js App Router uses folders.

```txt
src/app/page.tsx
```

becomes:

```txt
/
```

```txt
src/app/dashboard/page.tsx
```

becomes:

```txt
/dashboard
```

```txt
src/app/accounts/page.tsx
```

becomes:

```txt
/accounts
```

### File-Based Routing

The route is determined by the folder path under `app`.

Only certain special files create behavior:

| File | Meaning |
|---|---|
| `page.tsx` | route UI |
| `layout.tsx` | persistent wrapper |
| `loading.tsx` | loading UI |
| `error.tsx` | error boundary |
| `not-found.tsx` | 404 UI |
| `template.tsx` | remounted wrapper |
| `route.ts` | API endpoint / route handler |

Vue comparison:

Vue Router:

```js
const routes = [
  { path: '/dashboard', component: Dashboard }
]
```

Next App Router:

```txt
app/dashboard/page.tsx
```

---

## 6. Layouts

A layout wraps routes.

Root layout:

```txt
src/app/layout.tsx
```

Example:

```tsx
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

### Nested Layouts

You can add:

```txt
app/dashboard/layout.tsx
```

That layout wraps only `/dashboard` and its child routes.

### Layouts Persist

When navigating between child pages, layouts can stay mounted.

This is useful for:

- sidebars
- nav bars
- shared shells
- tabs

### Professional Rule

Put route-wide structure in layouts, not repeated in every page.

But avoid over-nesting layouts if it makes the app harder to reason about.

---

## 7. Pages

A page is the UI for a route.

```tsx
export default function Page() {
  return <main>Hello</main>;
}
```

Pages in the App Router are server components by default.

They can be async:

```tsx
export default async function Page() {
  const data = await loadData();
  return <main>{data.title}</main>;
}
```

This is normal in Next.js.

Vue comparison:

In Vue, route components usually mount in the browser and fetch in `created`/`mounted`.

In Next, a page can fetch before the browser receives the rendered page.

---

## 8. Dynamic Routes

Dynamic route segment:

```txt
app/transactions/[id]/edit/page.tsx
```

Matches:

```txt
/transactions/abc/edit
/transactions/123/edit
```

The page receives params:

```tsx
type Props = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: Props) {
  const { id } = await params;
}
```

Depending on Next version/config, `params` may be async in App Router.

### Catch-All Routes

```txt
app/docs/[...slug]/page.tsx
```

Matches:

```txt
/docs/a
/docs/a/b
/docs/a/b/c
```

Optional catch-all:

```txt
app/docs/[[...slug]]/page.tsx
```

Also matches:

```txt
/docs
```

---

## 9. Route Groups

Route groups use parentheses:

```txt
app/(marketing)/page.tsx
app/(app)/dashboard/page.tsx
```

The group name does not affect the URL.

Examples:

```txt
app/(marketing)/about/page.tsx -> /about
app/(app)/dashboard/page.tsx -> /dashboard
```

Use route groups to organize:

- marketing pages
- authenticated app pages
- admin pages
- different layouts

Professional rule:

Use route groups when they clarify layout/ownership. Do not create groups just to feel organized.

---

## 10. Loading, Error, Not Found, and Template Files

### `loading.tsx`

Shown while a route segment loads.

```tsx
export default function Loading() {
  return <p>Loading...</p>;
}
```

### `error.tsx`

Client error boundary for a route segment.

Must be a client component:

```tsx
'use client';

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return <button onClick={reset}>Try again</button>;
}
```

### `not-found.tsx`

Shown when `notFound()` is called.

```tsx
import { notFound } from 'next/navigation';

if (!item) notFound();
```

### `template.tsx`

Like layout, but remounts on navigation.

Use when you need fresh state per route navigation.

Most apps need layouts more often than templates.

---

## 11. Server Components

Server components are one of the most important App Router concepts.

By default, this is a server component:

```tsx
export default async function DashboardPage() {
  const data = await loadDashboard();
  return <Dashboard data={data} />;
}
```

### Server Components Can

- read files
- query databases
- use secrets
- call server-only functions
- await promises
- reduce client bundle size
- render HTML before JS loads

### Server Components Cannot

- use `useState`
- use `useEffect`
- access `window`
- access `document`
- access `localStorage`
- attach event handlers like `onClick`

### Why They Matter

Server components let you avoid shipping unnecessary JS to the browser.

Professional rule:

> Keep components server-side until they need browser interactivity.

### Good Server Component Use

```tsx
export default async function AccountsPage() {
  const accounts = await listAccountsWithBalances();
  return <AccountsList accounts={accounts} />;
}
```

### Bad Server Component Use

Trying to use browser state:

```tsx
export default function Page() {
  const [open, setOpen] = useState(false); // wrong unless 'use client'
}
```

---

## 12. Client Components

A client component starts with:

```tsx
'use client';
```

Example:

```tsx
'use client';

import { useState } from 'react';

export function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

### Client Components Can

- use hooks
- handle clicks/forms
- access browser APIs
- use localStorage
- use IndexedDB
- use browser-only libraries

### Client Components Should Not

- import server-only DB code
- import Node-only libraries
- contain secrets
- become huge page-sized blobs unnecessarily

### Important Rule: Client Boundary Spreads Down

If a file has `'use client'`, everything it imports becomes part of the client graph unless it is type-only or specially handled by Next.

This is huge.

Bad:

```tsx
'use client';
import { db } from '@/core/db/client';
```

Now you tried to put DB code into the browser bundle.

### Passing Server Components As Children

A client component can receive server-rendered children:

```tsx
<ClientShell>
  <ServerContent />
</ClientShell>
```

But a client component cannot directly import a server component.

---

## 13. Server Actions

Server actions are functions that run on the server.

```ts
'use server';

export async function createPost(input: CreatePostInput) {
  // server code
}
```

You can call them from forms or client components.

### Why Server Actions Exist

They reduce the need to manually create API endpoints for every mutation.

SPA way:

```ts
await fetch('/api/posts', { method: 'POST', body: JSON.stringify(data) });
```

Server action way:

```ts
await createPost(data);
```

The function call crosses the network, but Next hides the plumbing.

### Server Action Rules

Server actions:

- must run on the server
- can access DB/secrets
- should validate input
- should handle authorization
- should revalidate cache when needed
- should return serializable data

### Using With Forms

You can use server actions directly as form actions:

```tsx
async function createInvoice(formData: FormData) {
  'use server';
}

export function Form() {
  return <form action={createInvoice}>...</form>;
}
```

Or call them from client-side form handlers.

### Professional Rule

Always validate server action input. Never trust the browser.

Use Zod, Valibot, or similar.

---

## 14. Route Handlers

Route handlers are API endpoints in the App Router.

File:

```txt
app/api/health/route.ts
```

Example:

```ts
export async function GET() {
  return Response.json({ ok: true });
}
```

Supported methods:

- `GET`
- `POST`
- `PUT`
- `PATCH`
- `DELETE`
- `HEAD`
- `OPTIONS`

### Server Actions vs Route Handlers

Use server actions for:

- app-internal mutations
- form submissions
- direct component-to-server operations

Use route handlers for:

- public APIs
- webhooks
- third-party integrations
- health checks
- non-React clients
- file/stream responses

Professional rule:

Do not create API routes by habit if server actions are simpler and private to the app.

---

## 15. Rendering Modes

Next.js has several rendering strategies.

### 15.1 Static Rendering

Page is generated at build time.

Good for:

- marketing pages
- docs
- blog posts
- content that rarely changes

### 15.2 Dynamic Rendering

Page is rendered per request.

Good for:

- dashboards
- user-specific pages
- frequently changing data
- pages using cookies/headers

In code:

```ts
export const dynamic = 'force-dynamic';
```

### 15.3 Incremental Static Regeneration

Static page can be regenerated after a time interval.

Example:

```ts
export const revalidate = 60;
```

This means cached output can be refreshed about every 60 seconds.

### 15.4 Client-Side Rendering

Some parts render only in the browser.

Example:

```ts
dynamic(() => import('./Chart'), { ssr: false });
```

Good for:

- browser-only libraries
- charts
- maps
- editors
- components needing `window`

Professional rule:

Choose the rendering mode based on data freshness, SEO, interactivity, and bundle cost.

---

## 16. Caching and Revalidation

Caching is one of the hardest parts of professional Next.js.

Next may cache:

- fetch requests
- rendered routes
- static assets
- RSC payloads
- client router cache

### 16.1 `fetch` Caching

In server components, `fetch` can be cached by default depending on usage and config.

Examples:

```ts
await fetch(url, { cache: 'no-store' });
```

means do not cache.

```ts
await fetch(url, { next: { revalidate: 60 } });
```

means cache and revalidate periodically.

### 16.2 `revalidatePath`

Used after mutations:

```ts
import { revalidatePath } from 'next/cache';

revalidatePath('/dashboard');
```

This invalidates cached data for a path.

### 16.3 `revalidateTag`

You can tag fetches and revalidate by tag.

Useful in larger apps.

Example:

```ts
fetch(url, { next: { tags: ['accounts'] } });
revalidateTag('accounts');
```

### 16.4 `router.refresh()`

From a client component:

```ts
const router = useRouter();
router.refresh();
```

This refreshes the current route's server component payload.

### Professional Rule

After a mutation, know what needs to update:

- current page only?
- multiple pages?
- a tagged data group?
- client local cache?

Do not randomly call every revalidation function.

---

## 17. Data Fetching

### 17.1 Fetch In Server Components

You can do:

```tsx
export default async function Page() {
  const res = await fetch('https://api.example.com/items');
  const items = await res.json();
  return <List items={items} />;
}
```

### 17.2 Database Reads In Server Components

In full-stack apps, you can skip HTTP and read DB directly:

```tsx
export default async function Page() {
  const accounts = await listAccounts();
  return <Accounts accounts={accounts} />;
}
```

This is common in Next.

### 17.3 Client Fetching

You may still fetch in client components when:

- data depends on browser-only state
- polling/live updates are needed
- you are using SWR/TanStack Query
- interaction drives small client-only updates

But do not default to client fetching for everything.

### Professional Rule

If data can be loaded on the server, start there.

---

## 18. Forms and Mutations

Forms in Next can work several ways.

### 18.1 Native Form + Server Action

```tsx
export function Form() {
  return (
    <form action={createThing}>
      <input name="title" />
      <button type="submit">Save</button>
    </form>
  );
}
```

Good for:

- simple forms
- progressive enhancement
- less client JS

### 18.2 Client Form + Server Action

```tsx
'use client';

export function Form() {
  const onSubmit = async () => {
    await createThing(data);
  };
}
```

Good for:

- complex validation
- optimistic UI
- conditional fields
- offline behavior

### 18.3 Form Libraries

Common:

- React Hook Form
- Zod
- TanStack Form

Professional rule:

For serious forms:

- validate in browser for UX
- validate again on server for security
- show clear error states
- handle pending state
- avoid duplicate submits

---

## 19. Navigation

### 19.1 Link

Use Next's `Link`:

```tsx
import Link from 'next/link';

<Link href="/dashboard">Dashboard</Link>
```

Do not use raw `<a>` for internal navigation unless you need full page reload.

### 19.2 useRouter

In client components:

```tsx
'use client';

import { useRouter } from 'next/navigation';

const router = useRouter();
router.push('/transactions');
router.refresh();
```

### 19.3 redirect

In server components/actions:

```ts
import { redirect } from 'next/navigation';

redirect('/login');
```

### 19.4 notFound

```ts
import { notFound } from 'next/navigation';

if (!item) notFound();
```

---

## 20. Metadata and SEO

### Static Metadata

```ts
export const metadata = {
  title: 'Dashboard',
  description: '...',
};
```

### Dynamic Metadata

```ts
export async function generateMetadata({ params }) {
  const item = await loadItem(params.id);
  return { title: item.title };
}
```

### Root Metadata

Often in:

```txt
app/layout.tsx
```

Includes:

- title
- description
- icons
- manifest
- Open Graph
- Twitter cards

Professional rule:

Every public route should have intentional metadata.

For private apps, metadata still matters for installability and polish.

---

## 21. Images, Fonts, and Static Assets

### 21.1 Static Assets

Put static files in:

```txt
public/
```

Use:

```tsx
<img src="/logo.png" />
```

### 21.2 Next Image

Next has an optimized `<Image />` component:

```tsx
import Image from 'next/image';
```

Use it for:

- responsive images
- optimized formats
- lazy loading
- remote images with config

### 21.3 Fonts

Next supports `next/font`.

Benefits:

- self-hosted fonts
- reduced layout shift
- automatic optimization

Professional rule:

Avoid loading fonts from random CSS imports when `next/font` can do it better.

---

## 22. CSS and Styling

Next supports many styling approaches:

- global CSS
- CSS modules
- Tailwind
- Sass
- CSS-in-JS
- component libraries

### Global CSS

Imported in root layout:

```ts
import './globals.css';
```

### CSS Modules

```txt
Button.module.css
```

Scoped classes.

### Tailwind

Utility classes in JSX.

Professional rule:

Pick a styling system and be consistent.

For app/product UI, keep layout predictable:

- consistent spacing
- accessible focus states
- no random one-off visual systems

---

## 23. API Design In Next.js

You have three backend options:

1. Server components for reads.
2. Server actions for app mutations.
3. Route handlers for APIs/webhooks.

### Good API Boundary

For internal app:

```txt
Page/server component -> query function -> DB
Client form -> server action -> DB
```

For external API:

```txt
External caller -> route handler -> service -> DB
```

Professional rule:

Do not create unnecessary HTTP APIs for server-rendered pages. If the server component can call the query directly, let it.

---

## 24. Authentication and Authorization

Burnrate currently has no auth because it is single-user personal deployment.

In normal Next apps, auth matters a lot.

Common auth options:

- Auth.js
- Clerk
- Supabase Auth
- custom session cookies
- JWT with care

### Authentication vs Authorization

Authentication:

> Who are you?

Authorization:

> Are you allowed to do this?

### Where To Check Auth

- server components before rendering private data
- server actions before mutations
- route handlers before API responses
- middleware only for broad route gating

Professional rule:

Never trust client-side auth checks alone.

Bad:

```tsx
if (!user) hideButton();
```

Good:

```ts
const user = await requireUser();
await assertCanEdit(user, record);
```

inside the server action too.

---

## 25. Middleware

Middleware runs before routes.

File:

```txt
middleware.ts
```

Use for:

- redirects
- auth gating
- locale detection
- request rewriting
- lightweight header logic

Do not use middleware for:

- heavy DB work
- complex business logic
- large dependencies

Professional rule:

Middleware should be small and fast.

---

## 26. Environment Variables

Next supports `.env.local`.

### Server Variables

Normal env vars are only safe on the server:

```txt
DATABASE_URL=...
SECRET_KEY=...
```

### Client Variables

To expose to browser, variable must start with:

```txt
NEXT_PUBLIC_
```

Example:

```txt
NEXT_PUBLIC_SITE_URL=https://example.com
```

Professional rule:

Never put secrets in `NEXT_PUBLIC_*`.

If it is public, assume every user can see it.

---

## 27. TypeScript In Next.js

Use TypeScript seriously.

### Page Props

Dynamic route:

```tsx
type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string }>;
};
```

### Component Props

```tsx
type ButtonProps = {
  label: string;
  disabled?: boolean;
};
```

### Server Action Inputs

Prefer schema validation:

```ts
const parsed = InputSchema.parse(input);
```

### Professional Rule

Types are not enough at runtime. Validate inputs crossing boundaries.

Boundaries:

- browser -> server
- API -> server
- DB -> app
- external service -> app

---

## 28. Performance

Performance in Next has several layers.

### 28.1 Server Performance

Watch:

- slow database queries
- waterfalls
- unnecessary dynamic rendering
- too much work in layouts

Use:

```ts
await Promise.all([...])
```

when independent data can load in parallel.

### 28.2 Client Performance

Watch:

- large client components
- heavy libraries in first load
- unnecessary hydration
- charts/editors/maps in main bundle

Use:

- server components
- dynamic imports
- smaller client islands
- memoization only where useful

### 28.3 Network Performance

Watch:

- too many API calls
- repeated fetches
- uncompressed assets
- huge images

### 28.4 Build Output

Next build shows route sizes:

```txt
Route /dashboard Size First Load JS
```

Professional rule:

Do not ignore route bundle size. It tells you when browser JS is creeping up.

---

## 29. Bundle Splitting

Dynamic import:

```tsx
import dynamic from 'next/dynamic';

const Chart = dynamic(() => import('./Chart'), {
  ssr: false,
  loading: () => <p>Loading chart...</p>,
});
```

Use for:

- charts
- rich text editors
- maps
- PDF viewers
- heavy admin tools
- browser-only libraries

Do not use dynamic imports everywhere. They add complexity and loading states.

Professional rule:

Split when a dependency is heavy or browser-only.

---

## 30. Streaming and Suspense

React/Next can stream parts of UI as they become ready.

```tsx
<Suspense fallback={<Skeleton />}>
  <SlowServerComponent />
</Suspense>
```

Benefits:

- faster first paint
- route can show shell early
- slow sections do not block everything

Professional rule:

Use Suspense around genuinely slow independent sections. Do not wrap everything blindly.

---

## 31. Error Handling

### Server Component Errors

Use `error.tsx` for route segment boundaries.

### Expected Errors

Handle expected errors explicitly.

Example:

- validation failed
- item not found
- not authorized

### Unexpected Errors

Let error boundary/logging handle them.

### Server Actions

Server actions should return useful error information or throw typed errors depending on app convention.

Professional rule:

Distinguish:

- validation error
- authorization error
- not found
- conflict
- infrastructure error

Users need different messages for each.

---

## 32. Security Rules

### Never Trust The Client

Even if a form validates in the browser, validate again on the server.

### Never Expose Secrets

No secrets in:

- client components
- `NEXT_PUBLIC_*`
- browser localStorage
- bundled JS

### Authorize Every Mutation

Every server action that changes data should check permission in multi-user apps.

### Avoid SQL Injection

Use ORM/query builders or parameterized SQL.

### Be Careful With HTML Injection

React escapes text by default.

Danger zone:

```tsx
dangerouslySetInnerHTML
```

Use only when necessary and sanitize content.

### CSRF

Server actions have framework protections, but understand CSRF when building cookie-authenticated route handlers.

### Rate Limiting

Public APIs and auth endpoints may need rate limits.

---

## 33. Testing

Testing layers:

### Unit Tests

Pure functions.

Examples:

- analytics
- formatting
- validation helpers

### Integration Tests

Multiple modules together.

Examples:

- server action with test DB
- export pipeline

### Component Tests

UI behavior.

### E2E Tests

Browser tests with Playwright/Cypress.

Examples:

- user logs transaction
- user changes setting
- user exports report

Professional rule:

Test pure business logic heavily. Smoke test UI flows. Do not unit test every div.

---

## 34. Deployment

Next.js deploys naturally to Vercel, but can also run on other platforms.

### Vercel

Vercel understands Next features:

- server rendering
- route handlers
- static assets
- image optimization
- environment variables

### Build Step

```bash
npm run build
```

### Runtime Step

```bash
npm run start
```

or platform-managed runtime.

### Environment Variables

Configure production secrets in the platform dashboard.

Professional rule:

Always run a production build locally before deploying risky changes.

---

## 35. Debugging

### Build Fails

Check:

- TypeScript errors
- server/client import mistakes
- missing env vars
- invalid dynamic imports
- package peer conflicts

### Runtime Fails In Browser

Check:

- console error
- network tab
- stale service worker
- hydration mismatch
- missing chunk 404

### Runtime Fails On Server

Check:

- terminal logs
- Vercel logs
- DB connection
- env vars
- server action errors

### Hydration Fails

Likely causes:

- rendering different values server vs client
- using `Date.now()` during render
- using `Math.random()` during render
- reading localStorage during render
- theme mismatch

### Module Not Found / Undefined Call

Likely causes:

- stale build chunks
- service worker cache
- dynamic import path problem
- server/client boundary problem

---

## 36. Professional Next.js Rules

### Rule 1: Server First

Start with server components. Move to client only when needed.

### Rule 2: Keep Client Components Small

Client components cost browser JS.

### Rule 3: Validate Every Boundary

Validate:

- form inputs
- server action inputs
- route handler bodies
- DB rows if needed
- external API responses

### Rule 4: Understand Your Caching

Know whether a page is:

- static
- dynamic
- revalidated
- client-fetched

### Rule 5: Revalidate Intentionally

After mutation, update the right cache.

### Rule 6: Do Not Leak Secrets

Server-only secrets must stay server-only.

### Rule 7: Watch Bundle Size

Heavy client dependencies should be isolated.

### Rule 8: Prefer Direct Server Reads Over Internal HTTP

Do not call your own API route from a server component just to read DB data.

Bad:

```ts
await fetch('http://localhost:3000/api/accounts');
```

Good:

```ts
await listAccounts();
```

### Rule 9: Use Route Handlers For Real APIs

Not every mutation needs an API route.

### Rule 10: Keep Business Logic Out Of Components

Components should compose UI and call services. Important calculations belong in pure functions.

### Rule 11: Treat `use client` As A Cost

It is not bad, but it has weight.

Ask:

- Does this need browser state?
- Does this need effects?
- Does this need event handlers?
- Does this use a browser-only library?

If no, keep it server-side.

### Rule 12: Design Loading and Error States

Production apps need:

- loading states
- empty states
- error states
- retry paths

### Rule 13: Keep URLs Meaningful

Use search params for shareable filters:

```txt
/transactions?kind=expense&from=2026-05-01
```

Do not hide important page state only in client memory.

### Rule 14: Use Progressive Enhancement Where It Fits

Simple forms can work without huge client JS.

### Rule 15: Read Build Output

Build output is feedback. Route sizes matter.

---

## 37. Common Mistakes

### Mistake 1: Making The Whole App Client-Side

Putting `'use client'` at the top of large page/layout files destroys many Next benefits.

### Mistake 2: Importing Server Code Into Client Code

This causes build/runtime problems.

### Mistake 3: Fetching Everything After Mount

If data can be loaded on the server, do it there.

### Mistake 4: Not Understanding Cache

You mutate data but page does not update.

Usually you forgot:

```ts
revalidatePath(...)
```

or:

```ts
router.refresh()
```

### Mistake 5: Using `Date.now()` In Rendered Output

Can cause hydration mismatch and nondeterminism.

### Mistake 6: Overusing Middleware

Middleware is not a general backend layer.

### Mistake 7: Duplicating Types

Use schema-derived types when possible.

### Mistake 8: Ignoring Accessibility

Professional apps need:

- labels
- keyboard navigation
- focus states
- semantic HTML
- color contrast

### Mistake 9: Shipping Huge Client Libraries In Main Routes

Charts, editors, PDF tools, maps: split them.

### Mistake 10: Forgetting Production Build

Dev mode can hide issues. Always run:

```bash
npm run build
```

---

## 38. Learning Path

### Stage 0: React Bridge

Before deep Next.js work, make sure you can build small React components:

- a counter with `useState`
- a form input with `onChange`
- a list with stable keys
- a parent component passing props to a child
- a component that accepts `children`

If those feel confusing, pause and practice React for a day. Next.js adds server rendering, routing, caching, and deployment on top of React. It is much easier when the component model feels normal.

### Stage 1: Basic React

Learn:

- components
- props
- state
- events
- hooks
- JSX

### Stage 2: App Router Basics

Learn:

- `app/page.tsx`
- `layout.tsx`
- nested routes
- dynamic routes
- `Link`
- `useRouter`

### Stage 3: Server vs Client

Learn:

- server components
- client components
- `'use client'`
- what can run where

### Stage 4: Data

Learn:

- server component reads
- server actions
- route handlers
- caching
- revalidation

### Stage 5: Production Features

Learn:

- metadata
- error/loading states
- dynamic imports
- image/font optimization
- env vars
- deployment

### Stage 6: Professional Architecture

Learn:

- feature slices
- validation schemas
- pure business logic
- testing strategy
- security boundaries
- performance budgets

### Stage 7: Build Full Features

Practice by implementing one feature at a time:

1. Create a route.
2. Load data in a Server Component.
3. Render a useful empty state.
4. Add a form.
5. Validate with Zod.
6. Mutate with a Server Action.
7. Revalidate the route or cache tag.
8. Add loading/error states.
9. Add tests for business logic and risky UI behavior.

That loop is the heart of professional App Router development.

---

## 39. Full Request Lifecycle

To understand Next.js deeply, you need to know what happens from browser request to interactive page.

### 39.1 First Page Load

When a user directly visits:

```txt
/dashboard
```

the rough lifecycle is:

```txt
1. Browser requests /dashboard.
2. Next.js matches app/dashboard/page.tsx.
3. Next.js composes parent layouts:
   app/layout.tsx
   app/dashboard/page.tsx
4. Server Components execute on the server.
5. Server Components fetch DB/API data.
6. Next.js renders HTML and an RSC payload.
7. Browser receives HTML and starts showing UI.
8. Browser downloads JS for Client Components.
9. React hydrates Client Components.
10. User can interact with hydrated islands.
```

Key idea:

```txt
HTML can appear before all JavaScript is ready.
```

That is different from many SPAs.

### 39.2 Client-Side Navigation

When a user clicks:

```tsx
<Link href="/transactions">Transactions</Link>
```

Next does not usually reload the full document. It requests the React Server Components payload for the new route and swaps the changed route segments.

Rough flow:

```txt
1. User clicks Link.
2. Next router intercepts navigation.
3. Next requests RSC payload for target route.
4. Shared layouts stay mounted when possible.
5. Changed page segment updates.
6. Client component state in preserved layouts remains.
```

This is why layouts matter. A layout can preserve state across child navigation.

### 39.3 Back/Forward Navigation

The browser and Next router cache can restore previous route payloads and scroll positions.

Professional lesson:

If data looks stale only on back/forward navigation, think about the client-side Router Cache and whether you need:

```ts
router.refresh()
```

or a mutation-triggered revalidation.

### 39.4 Server Action Lifecycle

When a client component calls a server action:

```ts
await createTransaction(input);
```

the rough lifecycle is:

```txt
1. Client serializes action call and arguments.
2. Browser sends POST request to Next.
3. Server action executes on server.
4. Server action validates input.
5. Server action mutates DB or performs work.
6. Server action may call revalidatePath/revalidateTag.
7. Result or error is serialized back.
8. Client component updates UI.
```

Server action arguments and return values must be serializable by React/Next. Do not return database connections, class instances, functions, or complex non-serializable objects.

### 39.5 Route Handler Lifecycle

When someone calls:

```txt
GET /api/health
```

Next maps it to:

```txt
app/api/health/route.ts
```

Then:

```txt
1. Route handler function runs.
2. It returns Response/NextResponse.
3. Browser or external caller receives HTTP response.
```

Route handlers are closer to traditional backend endpoints.

---

## 40. App Router File Conventions Deep Reference

The `app` directory has special filenames. Knowing them is essential.

### 40.1 `layout.tsx`

Persistent UI wrapper.

```tsx
export default function Layout({ children }: { children: React.ReactNode }) {
  return <section>{children}</section>;
}
```

Rules:

- Root layout must include `<html>` and `<body>`.
- Layouts preserve state across navigation.
- Layouts do not receive `searchParams`.
- Layouts can be async server components.

Use for:

- nav bars
- sidebars
- providers
- shared route shell

Avoid:

- putting page-specific data in high-level layouts unless it should be shared and cached.

### 40.2 `page.tsx`

Public route UI.

A folder is not publicly routable until it has a `page.tsx` or `route.ts`.

Example:

```txt
app/settings/page.tsx -> /settings
```

### 40.3 `loading.tsx`

Loading UI for a route segment. Next wraps the segment in Suspense automatically.

Use for:

- skeletons
- page-level loading states

Avoid:

- putting critical logic here
- making loading UI visually larger than final UI

### 40.4 `error.tsx`

Route segment error boundary.

Must be client component:

```tsx
'use client';
```

Receives:

```tsx
{ error, reset }
```

Use for unexpected render/load failures.

### 40.5 `global-error.tsx`

Catches errors in the root layout.

It replaces the whole document, so it must define its own `<html>` and `<body>`.

Use rarely, but know it exists.

### 40.6 `not-found.tsx`

Renders when `notFound()` is called or when route is not matched.

Use for:

- missing records
- unknown slugs
- deleted resources

### 40.7 `template.tsx`

Similar to layout, but remounts on navigation.

Use when you need:

- fresh animation state
- fresh client state
- remount behavior on every navigation

Most apps do not need many templates.

### 40.8 `route.ts`

Creates a route handler/API endpoint.

Example:

```ts
export async function GET() {
  return Response.json({ ok: true });
}
```

### 40.9 Metadata Files

Special files:

```txt
favicon.ico
icon.png
apple-icon.png
opengraph-image.tsx
twitter-image.tsx
robots.ts
sitemap.ts
manifest.ts
```

Use these for SEO/installability.

### 40.10 Private Folders

Folders starting with `_` are private:

```txt
app/_components/NavBar.tsx
```

They do not become routes.

### 40.11 Colocation

In the `app` directory, non-special files are not routes.

This is safe:

```txt
app/dashboard/page.tsx
app/dashboard/chart-utils.ts
app/dashboard/_components/Widget.tsx
```

Only `page.tsx` or `route.ts` makes a route accessible.

---

## 41. Route Segment Config

Route segment config lets you control rendering/caching/runtime behavior from a page, layout, or route handler.

### 41.1 `dynamic`

```ts
export const dynamic = 'auto';
```

Common values:

```ts
export const dynamic = 'force-dynamic';
export const dynamic = 'force-static';
export const dynamic = 'error';
```

Use `force-dynamic` when a page must render per request.

Example:

```ts
export const dynamic = 'force-dynamic';
```

Burnrate uses this on data-heavy personal pages.

### 41.2 `revalidate`

```ts
export const revalidate = 60;
```

Means route can be revalidated every 60 seconds.

Use for:

- mostly static data
- content pages
- product listings where slight staleness is fine

Special:

```ts
export const revalidate = 0;
```

forces dynamic rendering.

### 41.3 `fetchCache`

Advanced control for default fetch caching in a segment.

Examples:

```ts
export const fetchCache = 'force-no-store';
export const fetchCache = 'only-cache';
```

Professional rule:

Avoid `fetchCache` until you fully understand route caching. Prefer explicit fetch options first.

### 41.4 `runtime`

```ts
export const runtime = 'nodejs';
```

or:

```ts
export const runtime = 'edge';
```

Use Node for:

- databases requiring Node APIs
- filesystem/server libraries
- most normal full-stack app logic

Use Edge only when:

- low latency at edge matters
- your dependencies support Web APIs only
- you do not need Node-specific APIs

### 41.5 `preferredRegion`

On supported platforms, hints where a route should run.

Useful for:

- placing server code near database
- reducing latency

### 41.6 `maxDuration`

Sets max execution duration for supported platforms.

Useful for:

- long export routes
- slow AI/API tasks

But on free tiers, platform limits still apply.

### 41.7 Professional Rule

Use segment config as a scalpel, not a hammer.

If one page needs dynamic behavior, put the config on that page, not necessarily the root layout.

---

## 42. Params, Search Params, URL State, and Type Safety

### 42.1 `params`

Dynamic route:

```txt
app/posts/[id]/page.tsx
```

Page:

```tsx
type Props = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: Props) {
  const { id } = await params;
}
```

In modern Next versions, `params` and `searchParams` may be async. Burnrate follows that style in several routes.

### 42.2 `searchParams`

URL:

```txt
/transactions?kind=expense&page=2
```

Page:

```tsx
type Props = {
  searchParams: Promise<{ kind?: string; page?: string }>;
};

export default async function Page({ searchParams }: Props) {
  const sp = await searchParams;
}
```

### 42.3 URL State vs Client State

Use URL state for:

- filters
- pagination
- selected range
- shareable view state

Use client state for:

- open/closed popovers
- draft input
- local UI toggles
- not-important transient state

Professional rule:

If refreshing or sharing the URL should preserve it, put it in the URL.

### 42.4 Validating Search Params

Do not trust search params.

Use Zod or safe parsing:

```ts
const parsed = PeriodPresetSchema.safeParse(raw);
const preset = parsed.success ? parsed.data : DEFAULT_PERIOD;
```

### 42.5 Updating Search Params From Client

Client component:

```tsx
'use client';

const router = useRouter();
const pathname = usePathname();
const params = new URLSearchParams(searchParams);
params.set('page', '2');
router.push(`${pathname}?${params.toString()}`);
```

Use this for filters/pagination.

---

## 43. Parallel Routes and Intercepting Routes

These are advanced App Router features. You do not need them for every app, but professionals should know what they are.

### 43.1 Parallel Routes

Parallel routes use named slots:

```txt
app/dashboard/@analytics/page.tsx
app/dashboard/@activity/page.tsx
app/dashboard/layout.tsx
```

Layout:

```tsx
export default function Layout({
  analytics,
  activity,
}: {
  analytics: React.ReactNode;
  activity: React.ReactNode;
}) {
  return (
    <>
      {analytics}
      {activity}
    </>
  );
}
```

Use for:

- dashboards with independent panels
- split views
- modals with route state
- complex admin screens

Avoid for:

- simple pages
- basic layouts

### 43.2 Intercepting Routes

Intercepting routes let you show a route inside the current layout, often as a modal.

Example use case:

```txt
User is on /feed.
Clicks photo.
URL becomes /photo/123.
Photo appears as modal over /feed.
Direct visit to /photo/123 shows full page.
```

Common notation:

```txt
(.)photo
(..)photo
(...)photo
```

Use only when the UX needs URL-addressable modals or overlays.

Professional rule:

Parallel/intercepting routes are powerful but can confuse teams. Reach for them only when the URL behavior is truly valuable.

---

## 44. React Server Components Payload and Module Graphs

This is the part most SPA developers miss.

### 44.1 Two Outputs

Next server rendering produces:

```txt
1. HTML
2. RSC payload
```

HTML gives the browser something to show quickly.

RSC payload tells React how to reconcile server and client component trees.

### 44.2 Client Components Are References In Server Output

When a server component renders:

```tsx
<QuickAddForm accounts={accounts} />
```

and `QuickAddForm` is a client component, the server does not execute its browser hooks.

Instead, the RSC payload includes:

```txt
Client component reference + serialized props
```

Then the browser loads the JS module for that client component and hydrates it.

### 44.3 Module Graphs

There are two mental graphs:

```txt
Server module graph
Client module graph
```

A file with:

```tsx
'use client';
```

starts a client graph boundary.

Everything imported by that file must be safe for the browser unless it is type-only or specially supported.

### 44.4 Why `undefined.call` Happens

Errors like:

```txt
Cannot read properties of undefined (reading 'call')
```

can happen when the browser tries to require a client module ID that does not exist in the current loaded chunk map.

Common causes:

- stale service worker serving old chunks
- mismatched build assets
- bad dynamic import
- server/client graph confusion

Debug by checking:

- Network tab for 404 chunks
- Console for Workbox errors
- whether a client component imports server-only code

---

## 45. Directives: `use client`, `use server`, and `use cache`

### 45.1 `use client`

At the top of a module:

```tsx
'use client';
```

Means:

> This module exports client components or browser-side code.

Rules:

- Must appear before imports.
- Use only when needed.
- Pulls imports into client graph.

Use when component needs:

- state
- effects
- browser APIs
- event handlers
- client-only libraries

### 45.2 `use server`

At top of file:

```ts
'use server';
```

All exported async functions are server actions.

Inside function:

```ts
async function action() {
  'use server';
}
```

Marks that function as a server action.

Use for:

- mutations
- form submissions
- app-private server work callable from UI

### 45.3 `use cache`

Newer Next versions support cache directives for data-level caching.

Example:

```ts
export async function getUsers() {
  'use cache';
  return db.query.users.findMany();
}
```

Use with related cache APIs when you intentionally want reusable cached data.

Important:

Burnrate currently does not rely on `use cache`. It uses dynamic server reads and explicit pure computations.

Professional rule:

Do not add caching directives until you can explain invalidation.

---

## 46. Caching Deep Dive For Next 15

Caching changed significantly in Next 15 compared with older App Router tutorials.

### 46.1 Caches To Know

There are several caches:

```txt
Request memoization
Data cache
Full route cache
Client-side router cache
Browser HTTP cache
Service worker cache, if PWA
```

Do not call all of these "the cache" as if they are one thing.

### 46.2 Request Memoization

During one server render, identical fetches can be deduped.

If two components call the same fetch during the same render, React/Next can avoid doing the work twice.

Duration:

```txt
one render/request lifecycle
```

### 46.3 Data Cache

Persistent cache for data requests that opt into caching.

For fetch:

```ts
await fetch(url, { cache: 'force-cache' });
```

or:

```ts
await fetch(url, { next: { revalidate: 3600 } });
```

### 46.4 Full Route Cache

Cache of rendered route output for static/prerendered routes.

Invalidated when:

- data cache revalidates
- new deployment occurs
- route is dynamic and not cached

### 46.5 Client Router Cache

In-memory browser cache of RSC payloads for navigation.

In Next 15:

- page segments are not cached by default like older versions
- shared layout data can still be preserved
- back/forward can restore cached state
- loading states may be cached

### 46.6 GET Route Handlers In Next 15

In Next 15:

```txt
GET route handlers are not cached by default.
```

You can opt in:

```ts
export const dynamic = 'force-static';
```

### 46.7 `router.refresh()` Is Not Magic

`router.refresh()`:

- clears/refetches current client router payload
- does not directly clear Data Cache
- does not directly clear Full Route Cache

If server data is cached, you may also need:

```ts
revalidatePath(...)
```

or:

```ts
revalidateTag(...)
```

### 46.8 Practical Cache Decision Table

| Situation | Tool |
|---|---|
| Always fresh dashboard | `dynamic = 'force-dynamic'` or uncached DB reads |
| Blog refreshed hourly | `revalidate = 3600` |
| Product data reused many places | cached fetch or data cache |
| Mutation changed `/accounts` | `revalidatePath('/accounts')` |
| Mutation changed tagged data | `revalidateTag('accounts')` |
| Client needs fresh current route | `router.refresh()` |
| Stale localhost chunks | unregister service worker / clear caches |

### 46.9 Professional Cache Rule

Before adding cache, write down:

```txt
What is cached?
Who can see it?
How long can it be stale?
What invalidates it?
```

If you cannot answer those four questions, do not cache it yet.

---

## 47. Mutation Patterns With React 19

Modern React and Next have several mutation patterns.

### 47.1 Plain Client Handler

```tsx
'use client';

async function onSubmit() {
  await saveThing(input);
}
```

Good for:

- complex forms
- custom validation
- optimistic UI

### 47.2 Form Action

```tsx
<form action={createThing}>
  <input name="title" />
  <button>Save</button>
</form>
```

Good for:

- simple forms
- progressive enhancement
- less JavaScript

### 47.3 `useActionState`

React 19 hook for action result state:

```tsx
'use client';

const [state, formAction, pending] = useActionState(createUser, initialState);

return <form action={formAction}>...</form>;
```

Server action signature changes:

```ts
export async function createUser(prevState: State, formData: FormData) {
  ...
}
```

Use for:

- validation errors
- pending state
- server-returned messages

### 47.4 `useFormStatus`

Used inside a child submit button:

```tsx
'use client';

import { useFormStatus } from 'react-dom';

function SubmitButton() {
  const { pending } = useFormStatus();
  return <button disabled={pending}>Save</button>;
}
```

Useful when parent form is a server component.

### 47.5 `useOptimistic`

Optimistically update UI before server confirms.

Good for:

- chat messages
- likes
- list append/remove

Be careful with financial data. Optimistic UI is fine, but you need reconciliation and failure handling.

### 47.6 Professional Mutation Checklist

For every mutation:

- What validates input?
- What authorizes the user?
- What database rows change?
- What cache/path/tag must revalidate?
- What does the UI show while pending?
- What happens on error?
- Is optimistic UI safe?
- Does the mutation need idempotency?

---

## 48. Cookies, Headers, Draft Mode, and Request-Time APIs

### 48.1 `cookies()`

Server-only API:

```ts
import { cookies } from 'next/headers';

const cookieStore = await cookies();
const session = cookieStore.get('session');
```

Reading cookies generally makes rendering request-specific.

Use for:

- sessions
- preferences that must be server-known
- auth

### 48.2 `headers()`

Server-only API:

```ts
import { headers } from 'next/headers';

const h = await headers();
const userAgent = h.get('user-agent');
```

Use for:

- user agent checks
- host/protocol logic
- request metadata

Avoid using headers when not needed because it can force dynamic rendering.

### 48.3 Draft Mode

Draft Mode lets CMS previews bypass static caching.

Useful for:

- blogs
- CMS pages
- editorial previews

Not usually needed for personal finance apps.

### 48.4 Professional Rule

Request-time APIs make output depend on the current request.

Ask:

```txt
Does this route still make sense as static if it reads cookies/headers?
```

Usually no.

---

## 49. Node Runtime vs Edge Runtime

Next can run server code in different runtimes.

### 49.1 Node Runtime

Default for most full-stack apps.

Supports:

- Node APIs
- many database drivers
- server libraries
- filesystem in limited deployment contexts

Use for:

- Drizzle/libSQL
- PDF generation
- complex server actions
- most app logic

### 49.2 Edge Runtime

Runs closer to users with Web APIs.

Pros:

- low latency
- globally distributed

Cons:

- no full Node API
- dependency limitations
- database connections can be tricky

Use for:

- lightweight redirects
- simple personalization
- geo/header logic
- middleware-like tasks

### 49.3 Runtime Config

```ts
export const runtime = 'nodejs';
```

or:

```ts
export const runtime = 'edge';
```

Professional rule:

Use Node until you have a specific edge reason.

---

## 50. Providers, Context, and Third-Party Packages

### 50.1 React Context In App Router

React context providers are client-side if they use context state.

Example:

```tsx
'use client';

export function ThemeProvider({ children }) {
  return <Provider>{children}</Provider>;
}
```

Then in server layout:

```tsx
<ThemeProvider>{children}</ThemeProvider>
```

### 50.2 Keep Providers Low

Do not wrap the whole app in a huge client provider unless necessary.

Bad:

```tsx
// root layout becomes mostly client-driven
<MassiveClientProvider>
  {children}
</MassiveClientProvider>
```

Better:

```tsx
// server root remains server-rendered
// only interactive regions use client providers
```

### 50.3 Third-Party Packages Without `use client`

Some packages use hooks but do not mark their entry with `use client`.

Wrap them:

```tsx
'use client';

import { Carousel } from 'some-carousel';

export function CarouselClient(props) {
  return <Carousel {...props} />;
}
```

Then import `CarouselClient` from server components.

### 50.4 Provider Pattern In Burnrate

Burnrate root layout uses small client providers:

- `ThemeSync`
- `SyncProvider`
- `FlushProvider`
- `OutboxBadge`

Server actions are imported in the server layout and passed into providers as props where needed. This keeps the server/client boundary easier to reason about.

---

## 51. Advanced Data Architecture

### 51.1 Three Data Sources

A real app may have:

```txt
Server database
Server caches
Client state/cache
```

Do not confuse them.

### 51.2 Server Database

Canonical truth.

Examples:

- Postgres
- MySQL
- SQLite/libSQL
- MongoDB

### 51.3 Server Cache

Performance layer.

Examples:

- fetch cache
- data cache
- Redis
- CDN

### 51.4 Client State

Browser-only convenience.

Examples:

- form state
- open modal state
- local preferences
- optimistic UI

### 51.5 Professional Rule

For each piece of data, define:

```txt
Source of truth:
Where it is cached:
How it is invalidated:
Who can mutate it:
```

This prevents messy apps.

### 51.6 Avoid Double Fetching

Bad:

```txt
Server component fetches user.
Client component fetches same user again on mount.
```

Better:

```txt
Server component fetches user.
Pass user as props to client component.
Client refetches only if it truly needs live updates.
```

### 51.7 Avoid Internal HTTP From Server

Bad:

```ts
await fetch('http://localhost:3000/api/accounts');
```

from a server component.

Better:

```ts
await listAccounts();
```

Internal HTTP adds latency and complexity.

---

## 52. SEO and Metadata Deep Dive

### 52.1 Static Metadata

```ts
export const metadata = {
  title: 'My Page',
  description: '...',
};
```

Use when metadata does not need async data.

### 52.2 Dynamic Metadata

```ts
export async function generateMetadata({ params }) {
  const item = await getItem(params.id);
  return { title: item.title };
}
```

Use for:

- blog posts
- product pages
- user profiles

### 52.3 Metadata Inheritance

Nested routes inherit and can override parent metadata.

Root layout often defines defaults.

Pages define specific titles/descriptions.

### 52.4 Open Graph

Used for social previews.

Fields:

- title
- description
- images
- type
- url

### 52.5 Robots and Sitemap

Files:

```txt
app/robots.ts
app/sitemap.ts
```

Use for public websites.

Private apps may not need much SEO, but should still have basic metadata and icons.

---

## 53. Static Assets, Images, Fonts, and Scripts Deep Dive

### 53.1 `public/`

Everything in `public` is served at root.

```txt
public/logo.png -> /logo.png
```

Do not put secrets in `public`.

### 53.2 `next/image`

Use when you need optimization.

Benefits:

- responsive sizes
- lazy loading
- image format optimization
- avoids layout shift if dimensions are set

### 53.3 Remote Images

Configure allowed remote sources in `next.config.ts`.

Do not allow all domains casually.

### 53.4 `next/font`

Use for optimized font loading.

Benefits:

- self-hosting
- no external font request
- less layout shift

### 53.5 Scripts

Use `next/script` for third-party scripts.

Strategies:

- `beforeInteractive`
- `afterInteractive`
- `lazyOnload`
- `worker` where supported

Professional rule:

Third-party scripts are performance and privacy risks. Add them intentionally.

---

## 54. Observability and Instrumentation

Professional apps need visibility.

### 54.1 Logs

Server logs show in:

- terminal locally
- Vercel logs in production

Do not log secrets.

### 54.2 Error Tracking

Common tools:

- Sentry
- Highlight
- Logtail
- Axiom

Add only when justified.

### 54.3 Instrumentation File

Next supports an `instrumentation.ts` file for server startup instrumentation.

Use for:

- initializing tracing
- initializing monitoring SDKs
- server boot hooks

### 54.4 Web Vitals

Track:

- LCP
- CLS
- INP
- TTFB

Vercel Analytics can help.

### 54.5 Professional Rule

At minimum, know:

- Did the build pass?
- Did the route error?
- Did the server action fail?
- How slow is the page?
- How large is the client bundle?

---

## 55. Accessibility and UX Rules

Next.js does not automatically make your app accessible. React does not either.

### 55.1 Use Semantic HTML

Good:

```tsx
<button type="button">Save</button>
```

Bad:

```tsx
<div onClick={save}>Save</div>
```

### 55.2 Labels

Inputs need labels:

```tsx
<label htmlFor="email">Email</label>
<input id="email" />
```

### 55.3 Focus States

Keyboard users must see where focus is.

Never remove outlines without replacement.

### 55.4 Loading States

Buttons should indicate pending work.

```tsx
<button disabled={pending}>{pending ? 'Saving...' : 'Save'}</button>
```

### 55.5 Error States

Errors should be:

- visible
- specific
- close to the field/action
- accessible to screen readers when possible

### 55.6 Professional Rule

If you cannot use a feature with keyboard only, it is not finished.

---

## 56. Production Readiness Checklist

Before calling a Next app professional, check:

### Architecture

- [ ] Server/client boundaries are clear.
- [ ] Server components are used by default.
- [ ] Client components are small and necessary.
- [ ] Business logic is not trapped inside UI components.

### Data

- [ ] Inputs validated on server.
- [ ] Auth checked on server where needed.
- [ ] Mutations revalidate the right paths/tags.
- [ ] Cache behavior is understood.

### UI

- [ ] Loading states exist.
- [ ] Error states exist.
- [ ] Empty states exist.
- [ ] Forms prevent duplicate submit.
- [ ] Keyboard accessibility works.

### Performance

- [ ] `next build` route sizes reviewed.
- [ ] Heavy browser libraries dynamically imported where useful.
- [ ] Images optimized.
- [ ] No accidental huge client boundary.

### Deployment

- [ ] Env vars configured.
- [ ] Production build passes.
- [ ] Database migrations run.
- [ ] Smoke tests pass.
- [ ] Logs checked.

### Security

- [ ] Secrets are not in client bundle.
- [ ] No dangerous HTML without sanitization.
- [ ] Route handlers validate method/body.
- [ ] Multi-user apps enforce authorization.

---

## 57. Hands-On Feature Walkthrough

Reading concepts is useful, but Next.js clicks when you can build one complete feature. This walkthrough shows the professional shape of a small feature.

Example feature:

```txt
Goal: Add a Notes page where a user can list notes and create a new note.
Route: /notes
Data: notes table or in-memory example
Validation: Zod
Mutation: Server Action
UI: small Client Component form
```

### 57.1 Decide The Route

Create:

```txt
src/app/notes/page.tsx
```

In App Router, the folder path is the URL:

```txt
src/app/notes/page.tsx -> /notes
```

### 57.2 Keep The Page Server-Side

Start with a Server Component:

```tsx
// src/app/notes/page.tsx
import { listNotes } from '@/features/notes/queries';
import { CreateNoteForm } from '@/features/notes/components/CreateNoteForm';

export default async function NotesPage() {
  const notes = await listNotes();

  return (
    <main>
      <h1>Notes</h1>
      <CreateNoteForm />
      <ul>
        {notes.map((note) => (
          <li key={note.id}>{note.title}</li>
        ))}
      </ul>
    </main>
  );
}
```

The page can read from the database directly because it runs on the server.

Do not do this from a Server Component:

```tsx
// Avoid unnecessary HTTP calls from server to itself
const notes = await fetch('http://localhost:3000/api/notes');
```

If the same server owns the data, call the query function directly.

### 57.3 Define The Input Schema

```tsx
// src/features/notes/dto.ts
import { z } from 'zod';

export const CreateNoteInputSchema = z.object({
  title: z.string().min(1).max(120),
});

export type CreateNoteInput = z.infer<typeof CreateNoteInputSchema>;
```

Professional rule:

> The server validates the input even if the client already validated it.

Client validation improves UX. Server validation protects the system.

### 57.4 Add The Server Action

```tsx
// src/features/notes/actions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { CreateNoteInputSchema } from './dto';
import { createNote } from './queries';

type CreateNoteState = {
  ok: boolean;
  error: string;
};

export async function createNoteAction(
  _previousState: CreateNoteState,
  formData: FormData
): Promise<CreateNoteState> {
  const parsed = CreateNoteInputSchema.safeParse({
    title: formData.get('title'),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: 'Title is required.',
    };
  }

  await createNote(parsed.data);
  revalidatePath('/notes');

  return {
    ok: true,
    error: '',
  };
}
```

The action does four jobs:

1. receives input
2. validates input
3. mutates data
4. revalidates affected UI

Do not put database writes in a Client Component.

### 57.5 Add The Client Form

```tsx
// src/features/notes/components/CreateNoteForm.tsx
'use client';

import { useActionState } from 'react';
import { createNoteAction } from '../actions';

const initialState = {
  ok: false,
  error: '',
};

export function CreateNoteForm() {
  const [state, formAction, pending] = useActionState(
    createNoteAction,
    initialState
  );

  return (
    <form action={formAction}>
      <input name="title" aria-label="Title" />
      <button disabled={pending}>
        {pending ? 'Saving...' : 'Save'}
      </button>
      {state.error ? <p role="alert">{state.error}</p> : null}
    </form>
  );
}
```

This component is client-side because it uses a React hook. Keep it small.

### 57.6 Add Loading And Error Boundaries

Create:

```txt
src/app/notes/loading.tsx
src/app/notes/error.tsx
```

`loading.tsx`:

```tsx
export default function NotesLoading() {
  return <p>Loading notes...</p>;
}
```

`error.tsx`:

```tsx
'use client';

export default function NotesError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <section>
      <p>Could not load notes.</p>
      <button onClick={reset}>Try again</button>
    </section>
  );
}
```

`error.tsx` must be a Client Component because it receives a `reset` callback and handles a click.

### 57.7 Add Metadata

```tsx
// src/app/notes/page.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Notes',
};
```

Metadata belongs near the route it describes.

### 57.8 Test The Right Things

Good tests:

- schema accepts valid input
- schema rejects invalid input
- query maps database rows correctly
- action returns validation errors
- page shows empty state

Avoid brittle tests:

- checking every CSS class
- snapshotting whole pages
- mocking the framework heavily

### 57.9 Professional Review Checklist

Before merging a feature, ask:

- Is the page server-side by default?
- Are Client Components small and necessary?
- Is input validated on the server?
- Does mutation revalidate the right route/tag?
- Are loading, error, and empty states present?
- Are secrets kept out of the browser?
- Can the feature work with keyboard only?
- Are route sizes reasonable after `next build`?

That is the difference between "it works on my machine" and "this is production-shaped."

---

## 58. Professional Decision Trees

Use these when you feel stuck.

### 58.1 Should This Be A Server Component Or Client Component?

Use a Server Component when:

- it reads database/server data
- it does not need browser state
- it does not need event handlers
- it can render from props/data
- it should avoid shipping JavaScript

Use a Client Component when:

- it uses `useState`, `useEffect`, `useReducer`, or other client hooks
- it uses browser APIs like `window`, `document`, or `localStorage`
- it handles clicks, typing, drag/drop, or focus state
- it wraps a browser-only third-party library

Default answer:

```txt
Server Component first.
Small Client Component only where interactivity begins.
```

### 58.2 Should I Use A Server Action Or Route Handler?

Use a Server Action when:

- the mutation belongs to your app UI
- a form or button triggers the change
- you want direct integration with React forms
- you can call server code without creating an HTTP API

Use a Route Handler when:

- external systems call you
- you are building a public/internal HTTP API
- you need webhooks
- you need custom response headers/statuses
- another client outside your Next app consumes the endpoint

Default answer for normal app forms:

```txt
Server Action.
```

### 58.3 Should I Fetch On The Server Or Client?

Fetch on the server when:

- data is needed for initial render
- data uses secrets or database credentials
- SEO matters
- the page should load with content
- the data can be cached/revalidated

Fetch on the client when:

- data depends on browser-only state
- data updates very frequently after interaction
- the feature is purely client-side
- you are using a client cache intentionally

Default answer:

```txt
Server read for initial page data.
Client fetch only for interactive follow-up data.
```

### 58.4 Should I Use Local State Or Global State?

Use local state when:

- only one component or small subtree needs it
- it is temporary UI state
- it resets naturally when leaving the page

Use global state when:

- many distant components need the same client-side state
- the state must survive route changes
- the state is app-shell level, such as theme or offline status

Do not put server data in global client state just because it is convenient. In App Router, server data should usually be loaded by Server Components and passed down.

### 58.5 Should I Cache This?

Ask:

```txt
Can the user tolerate stale data?
How stale?
Who sees the cached result?
What event invalidates it?
```

Cache when:

- data is shared across users
- data changes rarely
- latency matters
- invalidation is clear

Avoid caching when:

- data is user-private and you are not intentionally scoping it
- correctness requires fresh reads
- invalidation is unclear
- you are still debugging the data flow

### 58.6 Should I Add Middleware?

Use middleware/proxy only for broad request-level concerns:

- redirects
- coarse auth gating
- locale routing
- request rewrites
- lightweight header logic

Do not use it for normal business logic, database-heavy logic, or page-specific data loading.

### 58.7 Should I Create An API Endpoint?

Create an API endpoint only when there is a real HTTP client:

- mobile app
- external integration
- webhook provider
- browser code that cannot use Server Actions
- separate service

If your own Server Component needs data, call the server function directly.

### 58.8 Should This Go In `app/`, `features/`, Or `core/`?

Use `app/` for:

- routes
- layouts
- route-level loading/error/not-found UI
- route handlers
- route composition

Use `features/` for:

- feature-specific components
- server actions
- DTO schemas
- queries
- feature helpers

Use `core/` for:

- domain rules
- analyzers
- export logic
- logic that must not depend on UI

For Burnrate specifically, exports must stay independent from UI and feature components.

---

## 59. Official References

Use official docs first when learning or verifying behavior:

- Next.js Getting Started: <https://nextjs.org/docs/app/getting-started>
- Next.js App Router project structure: <https://nextjs.org/docs/app/getting-started/project-structure>
- Server and Client Components: <https://nextjs.org/docs/app/getting-started/server-and-client-components>
- Route Handlers: <https://nextjs.org/docs/app/getting-started/route-handlers>
- Caching and revalidating: <https://nextjs.org/docs/app/getting-started/caching>
- Caching guide: <https://nextjs.org/docs/app/guides/caching>
- Forms and Server Actions: <https://nextjs.org/docs/app/guides/forms>
- Route Segment Config: <https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config>
- `use cache`: <https://nextjs.org/docs/app/api-reference/directives/use-cache>
- Metadata files: <https://nextjs.org/docs/app/api-reference/file-conventions/metadata>
- React Learn: <https://react.dev/learn>
- Next 15 changes: <https://nextjs.org/blog/next-15>
- Next.js deployment on Vercel: <https://vercel.com/docs/frameworks/nextjs>

Important note:

Next.js docs evolve. The official site may show a newer latest version than Burnrate uses. Burnrate is currently on Next 15.x, so when a behavior is version-sensitive, verify against the docs for the installed version or the relevant upgrade guide.

---

## 60. Glossary

### App Router

Modern Next routing system based on `app/` directory.

### Pages Router

Older Next routing system based on `pages/` directory.

### Server Component

React component rendered on the server.

### Client Component

React component rendered/hydrated in the browser. Marked with `'use client'`.

### Server Action

Server function callable from components/forms.

### Route Handler

API endpoint file using `route.ts`.

### Hydration

Process where browser React attaches interactivity to server-rendered HTML.

### RSC

React Server Components.

### SSR

Server-side rendering per request.

### SSG

Static site generation at build time.

### ISR

Incremental static regeneration.

### Revalidation

Invalidating cached data/output so fresh data is rendered.

### Middleware

Code that runs before route handling.

### Edge Runtime

Runtime closer to users with web-standard APIs but fewer Node APIs.

### Node Runtime

Server runtime with Node.js APIs.

### Bundle

JavaScript shipped to the browser.

### First Load JS

Amount of JS needed for the first visit to a route.

---

## Final Mental Model

A professional Next.js developer constantly asks:

```txt
Should this run on the server or in the browser?
How fresh does this data need to be?
What cache must update after mutation?
How much JavaScript am I shipping?
Where is validation enforced?
Can this route fail gracefully?
Are secrets and permissions protected?
```

If you can answer those questions, you are thinking like a Next.js developer.
