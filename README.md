# Applicant Tracking Dashboard (ATS)

A modern, minimalist, single-page **Applicant Tracking Dashboard** for technical
recruiters. The core surface is a **drag-and-drop Kanban board** for moving
candidates through hiring stages, with modal-driven data entry and
stage-triggered data collection.

Built with **Next.js (App Router) + TypeScript (strict) + Tailwind CSS** and
`@dnd-kit` for drag-and-drop. No paid services or API keys required.

---

## Assumptions

These defaults were chosen where the brief allowed a choice:

1. **Stack:** Next.js (App Router) + TypeScript + Tailwind — the smoothest path
   to GitHub → Vercel.
2. **India IC currency:** IC salaries are entered/displayed in **USD per hour**
   (`$45/hr`), matching the USD/USDT hourly contractor context.
3. **Interview-modal cancel:** Cancelling the interview modal **keeps the card in
   Teams Interview** and leaves interview fields empty (the move is not
   reverted). Details can be added later by dragging the card in again or via
   the card menu.
4. **Salary display formatting:** Salaries render as `symbol + comma-grouped
number` (e.g. `$120,000`, `R$ 250,000`, `Mex$ 900,000`) so grouping is
   consistent across all locales and matches the acceptance-criteria examples.
5. **Durable layer:** The client `localStorage` store is the durable source of
   truth during a testing session. The API routes simulate a real backend
   contract (called best-effort), so a stage move is never lost just because
   serverless memory reset. A stage PATCH only rolls back on a genuine server
   error (HTTP >= 500), not on an expected 404 for client-created rows.

---

## Tech stack

- **Framework:** Next.js 15 (App Router), React 18, TypeScript (strict mode)
- **Styling:** Tailwind CSS (custom components, no heavy UI kit)
- **Drag & drop:** `@dnd-kit/core` + `@dnd-kit/sortable`
- **State:** Zustand (lightweight, typed) + `localStorage` sync
- **Backend:** Next.js Route Handlers (in-memory mock store)

---

## Local setup

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>.

Production build check:

```bash
npm run build
npm run start
```

---

## Environment variables

**No environment variables are required.** The app runs fully out-of-the-box in
local dev and on Vercel.

`.env.example` documents the _optional_ variables you would add later if you swap
the mock data layer in `lib/db.ts` for a real database (e.g. Vercel KV or
Postgres). Copy it if needed:

```bash
cp .env.example .env.local
```

---

## Deploy: GitHub → Vercel

1. **Initialize the repo and push to GitHub:**

   ```bash
   git init
   git add .
   git commit -m "Initial commit: ATS dashboard"
   git branch -M main
   git remote add origin https://github.com/<your-username>/ats-dashboard.git
   git push -u origin main
   ```

2. **Import to Vercel:**
   - Go to <https://vercel.com/new> and import the GitHub repo.
   - Framework is auto-detected as **Next.js** — no build config changes needed.
   - Click **Deploy**.

3. **Verify:** open the deployed URL. The board loads with seeded candidates on a
   fresh load (no blank screen), and drag/drop + modals work immediately.

---

## Project structure

```text
app/
  api/candidates/route.ts        # GET, POST (mock backend)
  api/candidates/[id]/route.ts   # GET, PATCH, DELETE
  layout.tsx
  page.tsx                       # single-page dashboard
  globals.css
components/
  Board.tsx                      # Kanban board + DnD context
  Column.tsx
  CandidateCard.tsx
  NewCandidateModal.tsx
  InterviewModal.tsx             # stage-triggered modal
  FilterBar.tsx
  Modal.tsx                      # reusable modal shell
  Field.tsx                      # reusable form field
  ErrorBoundary.tsx              # prevents blank-screen crashes
lib/
  types.ts                       # all TypeScript types/enums
  currency.ts                    # formatSalary + country/currency config
  store.ts                       # client state + API calls
  db.ts                          # mock backend data layer
data/
  seed.ts                        # seed candidates
README.md
.env.example
```

---

## How persistence works

- On first load the client fetches the seed from `GET /api/candidates` (or falls
  back to the local seed module) and writes it to `localStorage`.
- Every create / move / interview-update / delete updates `localStorage`
  immediately (durable) and calls the matching API route best-effort.
- Because serverless memory resets between cold starts, `localStorage` is the
  durable layer during testing. To go to a real DB later, re-implement
  `lib/db.ts` only.

---

## Salary logic quick reference

| Case             | Input unit | Example display |
| ---------------- | ---------- | --------------- |
| India · Employee | LPA        | `₹ 24 LPA`      |
| India · IC       | USD/hour   | `$45/hr`        |
| USA              | USD/year   | `$120,000`      |
| Brazil           | BRL/year   | `R$ 250,000`    |
| Unknown country  | —          | grouped number  |
| Missing / NaN    | —          | `—` (em dash)   |

All salary rendering flows through `formatSalary()` in `lib/currency.ts`.

---

## Acceptance criteria checklist (Section 12)

1. ✅ Builds with `next build`, runs with `npm run dev` — no blank screen, no
   console errors (Error Boundary + defensive rendering).
2. ✅ Four Kanban columns with correct labels and live count badges.
3. ✅ Cards drag within and across columns; stage persists after reload
   (localStorage).
4. ✅ "New Candidate Call" modal collects all fields with inline validation and a
   disabled-until-valid submit.
5. ✅ Country dropdown includes USA, Canada, and every LATAM country in Section 5.
6. ✅ Selecting India reveals Salary Model (Employee/IC); Employee → ₹ LPA, IC →
   $/hr; hidden and cleared for other countries.
7. ✅ Non-India countries show salary in local currency with the correct symbol.
8. ✅ `formatSalary` never renders `undefined`/`NaN` and never throws.
9. ✅ Filtering by Job Title works across all four columns.
10. ✅ Dragging a card into Teams Interview auto-opens the interview modal
    (Interview Date, Technical Assessment Notes, Work Authorization, Client Next
    Steps) and only fires on stage entry, not on reorder within the column.
11. ✅ Mock backend + localStorage persistence works during testing.
12. ✅ UI is responsive (columns scroll horizontally on mobile, modals adapt),
    minimalist, accessible (focus trap, Esc to close, labeled inputs, dnd-kit
    keyboard support), and professional.
