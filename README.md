# Net-Learning 🌐

**An interactive, visual-first networking education platform** that takes a complete beginner to an advanced network engineer.

Every concept is taught with the **3-Step Visual Method**:

1. **WHAT is it?** — A simple English definition. No jargon.
2. **WHY do we need it?** — A real-world analogy a beginner already understands.
3. **HOW does it work?** — A visual, interactive animation or practical lab.

## Tech stack

| Layer      | Technology                                          |
| ---------- | --------------------------------------------------- |
| Framework  | Next.js 16 (App Router, Cache Components, Turbopack) |
| Styling    | Tailwind CSS 4 + shadcn/ui components               |
| Animations | Framer Motion                                       |
| Topologies | React Flow (`@xyflow/react`) — ships in Phase 2      |
| Backend    | Supabase (Postgres + Auth + Row Level Security)     |
| Theme      | next-themes (light / dark mode)                     |

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY

# 3. Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Supabase setup

The schema lives in [`supabase/migrations/`](supabase/migrations/) and the starter
curriculum in [`supabase/seed.sql`](supabase/seed.sql).

**Tables**

- `modules` — `id, title, what_is_it, why_we_need_it, how_it_works, difficulty_level, order_index`
- `labs` — `id, module_id, title, initial_topology_json, success_criteria`
- `user_progress` — `user_id, module_id, is_completed, last_visited` (composite PK)
- `glossary_terms` — `id, term, definition, example, order_index`

**Row Level Security**

- `modules`, `labs`, `glossary_terms`: readable by everyone (curriculum is public).
- `user_progress`: each user can only read/write their own rows (`auth.uid() = user_id`).

Apply the migration and seed:

```bash
# via the Supabase SQL editor, or the Supabase CLI
supabase db push
psql "$DATABASE_URL" -f supabase/seed.sql
```

## Architecture notes

- **Browser-first Supabase**: the browser talks to Supabase directly with the
  publishable/anon key (`src/lib/supabase/client.ts`, `src/lib/api.ts`).
  Server components never call Supabase; Postgres RLS is the security boundary.
  (This also lets the app run in sandboxed preview environments where the
  server has no outbound network.)
- **Auth**: `src/proxy.ts` does optimistic cookie-based redirects; the real
  session check happens in `AuthProvider` + `AuthGuard` in the browser.
- **Pages** are statically prerendered shells; data streams in client-side
  with skeletons and retry states.

## Project structure

```
src/
├── app/
│   ├── page.tsx                 # Public landing page
│   ├── login/ · signup/         # Auth screens
│   ├── auth/callback/           # PKCE code exchange
│   └── dashboard/
│       ├── layout.tsx           # Sidebar shell + AuthProvider
│       ├── page.tsx             # Overview
│       ├── curriculum/          # Module list
│       ├── labs/                # Interactive labs
│       ├── progress/            # Per-module checklist
│       ├── glossary/            # Searchable terms
│       └── learn/[moduleId]/    # Lesson page (What / Why / How)
├── components/
│   ├── ui/                      # shadcn/ui primitives
│   ├── views/                   # Client data views per route
│   └── …                        # sidebar, auth, motion, theme
└── lib/
    ├── api.ts                   # Client-side data API
    ├── supabase/                # Browser client + proxy helpers
    └── types.ts                 # Shared TypeScript types
supabase/
├── migrations/                  # Schema + RLS
└── seed.sql                     # Starter curriculum & glossary
```

## Roadmap

- [x] **Phase 1 — Foundation**: theme, auth, database schema, dashboard layout,
      lesson page UI with the dedicated visual container.
- [ ] **Phase 2 — Visual layer**: React Flow topologies, packet animations, and
      the interactive simulator inside the lesson "How" container.
- [ ] **Phase 3 — Labs engine**: run/break/fix labs with success-criteria checks.
