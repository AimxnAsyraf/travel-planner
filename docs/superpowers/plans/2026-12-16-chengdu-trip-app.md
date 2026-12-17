# Chengdu Trip App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an offline-first phone web app for a 5-person multi-city China trip. The owner edits and publishes snapshots, and companions view them.

**Architecture:** A Preact + TypeScript single-page app, built by Vite and served as static assets by one Cloudflare Worker. The same Worker exposes `/api/snapshot` (KV-backed, secret-protected PUT) and `/api/fx` (cached Frankfurter proxy). The client caches the shell (service worker) and the last snapshot (`localStorage`) so it works with no signal. Pure logic (validation, money, navigation links, sync) lives in framework-free modules with unit tests; views stay thin.

**Tech Stack:** TypeScript 5, Vite 6, Preact 10 + `preact-router`, `vite-plugin-pwa`, Vitest + `@testing-library/preact` + jsdom, Cloudflare Workers (static assets + KV) via `wrangler` 4, Playwright for one smoke test.

**Spec:** `docs/superpowers/specs/2026-12-16-chengdu-trip-app-design.md`

## Global Constraints

- All UI copy is in Bahasa Melayu, taken from `src/i18n/ms.ts`. No hard-coded English strings in views.
- Exactly 5 travellers. Every expense is split equally among all 5.
- Currencies are CNY (entered) and MYR (displayed). Money is stored as integer **fen** (CNY cents), never floats.
- MYR uses today's rate on every open. Fallback is the last cached rate, labelled with its date. If no rate was ever cached, show CNY only.
- Navigation targets Amap only. No Google or Apple Maps links.
- No personal phone numbers or ID documents in trip data. `validateTrip` rejects emergency contacts of kind `personal`.
- "Today" is computed in `Asia/Shanghai`.
- Theme colours: `--chili #C8102E`, `--tea #3E7C59`, `--paper #FBF6EE`, `--ink #1F1A17`.
- Target 360px-wide screens first. Touch targets ≥ 44px.
- Free tiers only: one Worker, one KV namespace.

## Review Focus

1. **Opening the app with no signal** after one earlier visit must show the cached trip and a "Kemas kini terakhir: <date>" banner, never a blank screen or spinner. Tested in Task 5 (`loadTrip` offline) and Task 11 (Playwright offline).
2. **The FX request fails or returns garbage.** The budget must show the cached rate with its date, or CNY only, never `NaN`/`RM 0.00`. Tested in Task 2 (`resolveRate`).
3. **Publish with a wrong secret, a stale `baseVersion`, or no signal.** The owner sees a clear Malay error and the local draft is kept. Tested in Task 4 (Worker 401/409) and Task 10 (draft survives failure).
4. **A 5-way split of an amount not divisible by 5** (e.g., ¥100.01). Balances must sum to exactly 0 fen and settle-up transfers must zero everyone out. Tested in Task 2.
5. **A place with no coordinates or no Chinese name.** The Amap link falls back to a keyword search, and the taxi card shows the English name with a "Tiada nama Cina" warning instead of crashing. Tested in Task 3.

---

## File Structure

```
src/
  model/types.ts        Trip data types (single source of truth)
  model/validate.ts     validateTrip(): runtime schema check
  model/sample.ts       sampleTrip fixture used by tests and dev
  money/split.ts        balances + settle-up (integer fen)
  money/fx.ts           rate resolution + formatting
  nav/amap.ts           Amap URLs + taxi-card text
  sync/store.ts         load / cache / draft / publish
  sync/ticks.ts         per-device checklist ticks
  time/today.ts         Asia/Shanghai date helpers
  i18n/ms.ts            all Malay copy
  ui/theme.css          Sichuan theme tokens
  ui/App.tsx            router + bottom nav + offline banner
  ui/views/*.tsx        Overview, Day, TaxiCard, Bookings, Budget, Lists, Emergency, Editor
worker/
  index.ts              fetch handler: /api/* + static assets
data/
  trip.seed.json        converted once from the owner's spreadsheet
wrangler.jsonc, vite.config.ts, tsconfig.json, package.json
tests/                  mirrors src/ and worker/; e2e/ for Playwright
```

---

### Task 1: Scaffold, data model and validation

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/model/types.ts`, `src/model/validate.ts`, `src/model/sample.ts`, `.gitignore`
- Test: `tests/model/validate.test.ts`

**Interfaces:**
- Produces (in `src/model/types.ts`):

```ts
export type TravellerId = string;
export interface Traveller { id: TravellerId; name: string }
export interface Place { name: string; nameZh?: string; addressZh?: string; city: string; cityZh?: string; lng?: number; lat?: number }
export type ItemKind = 'aktiviti' | 'makan' | 'pengangkutan' | 'penginapan';
export interface Item { id: string; time?: string /* "HH:MM" */; endTime?: string; kind: ItemKind; title: string; place?: Place; notes?: string; bookingId?: string }
export interface Stop { id: string; city: string; cityZh?: string; from: string; to: string /* ISO dates, inclusive */ }
export interface Day { date: string; stopId: string; items: Item[] }
export type BookingKind = 'penerbangan' | 'hotel' | 'kereta-api' | 'tiket' | 'lain';
export interface Booking { id: string; kind: BookingKind; title: string; ref?: string; at?: string /* ISO datetime */; place?: Place; url?: string; notes?: string }
export interface Expense { id: string; date: string; title: string; amountFen: number; paidBy: TravellerId }
export interface ListItem { id: string; text: string; group?: string }
export type EmergencyKind = 'hotel' | 'kedutaan' | 'perkhidmatan' | 'personal';
export interface EmergencyContact { id: string; kind: EmergencyKind; label: string; phone: string; address?: string }
export interface Trip {
  version: number; publishedAt: string; title: string;
  travellers: Traveller[]; stops: Stop[]; days: Day[]; bookings: Booking[];
  expenses: Expense[]; checklist: ListItem[]; packing: ListItem[]; emergency: EmergencyContact[];
}
```

- `validateTrip(x: unknown): { ok: true; trip: Trip } | { ok: false; errors: string[] }` in `src/model/validate.ts`
- `sampleTrip: Trip` in `src/model/sample.ts`: 5 travellers, 2 stops (Chengdu, Chongqing), 3 days, 1 hotel booking, 2 expenses, 1 item with no coordinates and no `nameZh`.

- [ ] **Step 1: Scaffold.** `npm create vite@latest . -- --template preact-ts`, then add the dev dependencies `vitest jsdom @testing-library/preact wrangler @cloudflare/workers-types vite-plugin-pwa preact-router`. Add the scripts `test: vitest run`, `dev: vite`, `build: vite build`, `deploy: npm run build && wrangler deploy`. Set Vitest `environment: 'jsdom'` in `vite.config.ts`.
- [ ] **Step 2: Write failing tests** in `tests/model/validate.test.ts`:
  - `accepts sampleTrip` → `ok === true`
  - `rejects travellers.length !== 5` → error contains `"travellers"`
  - `rejects non-integer amountFen` (`100.5`) → error contains `"amountFen"`
  - `rejects paidBy not in travellers` → error contains `"paidBy"`
  - `rejects emergency kind 'personal'` → error contains `"personal"`
  - `rejects day.stopId with no matching stop`, `rejects item.bookingId with no matching booking`
  - `rejects time not matching /^\d{2}:\d{2}$/`
- [ ] **Step 3: Run** `npx vitest run tests/model` → FAIL (module not found).
- [ ] **Step 4: Implement** `types.ts`, `sample.ts` and `validateTrip` as hand-written checks (no schema library). Collect all errors instead of stopping at the first.
- [ ] **Step 5: Run** `npx vitest run tests/model` → PASS.
- [ ] **Step 6: Commit** `git commit -am "scaffold app, trip model and validation"`

---

### Task 2: Money — split, settle-up, FX

**Files:**
- Create: `src/money/split.ts`, `src/money/fx.ts`
- Test: `tests/money/split.test.ts`, `tests/money/fx.test.ts`

**Interfaces:**
- Consumes: `Expense`, `Traveller` from Task 1.
- Produces:
  - `balances(expenses: Expense[], travellers: Traveller[]): Record<TravellerId, number>` gives fen: positive means owed money, negative means owes. The sum is always 0.
  - `settleUp(bal: Record<TravellerId, number>): { from: TravellerId; to: TravellerId; amountFen: number }[]`
  - `interface Rate { cnyToMyr: number; date: string; source: 'live' | 'cache' }`
  - `resolveRate(fetchLive: () => Promise<unknown>, cache: Storage, now: Date): Promise<Rate | null>`. It writes a valid live rate to `cache['fx']`, falls back to the cache, and returns `null` if there's no rate at all.
  - `formatCny(fen: number): string` gives `"¥1,234.56"`. `formatMyr(fen: number, rate: Rate): string` gives `"RM 789.01"`.

- [ ] **Step 1: Write failing tests:**
  - `even split`: A pays 50000 fen → A `+40000`, others `-10000`.
  - `indivisible split`: A pays 10001 fen → shares are 2001, 2000, 2000, 2000, 2000. Give the extra fen to traveller order index 0. Balances sum to 0.
  - `settleUp zeroes everyone`: applying the transfers to the balances gives all 0, with at most 4 transfers.
  - `resolveRate live`: fetch returns `{ rates: { MYR: 0.62 }, date: '2027-01-05' }` → `source 'live'`, and the cache is written.
  - `resolveRate fetch throws` with cache present → `source 'cache'` and the cached date.
  - `resolveRate garbage` (`{ rates: { MYR: "x" } }`, `0`, `NaN`) is treated as a failure.
  - `resolveRate nothing` → `null`.
  - `formatCny(123456) === "¥1,234.56"`
- [ ] **Step 2: Run** `npx vitest run tests/money` → FAIL.
- [ ] **Step 3: Implement.** Equal shares: `base = Math.floor(amount / n)`, then the remainder fen go one each to travellers in array order starting at index 0. `settleUp`: greedily match the largest debtor with the largest creditor.
- [ ] **Step 4: Run** `npx vitest run tests/money` → PASS.
- [ ] **Step 5: Commit** `git commit -am "money: equal split, settle-up, fx resolution"`

---

### Task 3: Amap links and taxi card

**Files:**
- Create: `src/nav/amap.ts`
- Test: `tests/nav/amap.test.ts`

**Interfaces:**
- Consumes: `Place`.
- Produces:
  - `amapUrl(p: Place): string`
    - With `lng`/`lat`: `https://uri.amap.com/marker?position={lng},{lat}&name={enc(nameZh ?? name)}&coordinate=gaode&callnative=1&src=chengdu-trip`
    - Without them: `https://uri.amap.com/search?keyword={enc(nameZh ?? name)}&city={enc(cityZh ?? city)}&callnative=1&src=chengdu-trip`
  - `taxiCard(p: Place): { big: string; small?: string; warning?: string }`
    - `big` is `nameZh` if present, else `name`. `small` is `addressZh`.
    - `warning` is `ms.noChineseName` when `nameZh` is missing.

- [ ] **Step 1: Verify the URL format against live Amap docs.** Open https://lbs.amap.com/api/uri-api/summary and confirm the `marker` and `search` parameter names. If they differ, update the two templates above before writing the tests. (A secondary source confirming the pattern: https://www.cnblogs.com/xw-que/p/6728958.html.)
- [ ] **Step 2: Write failing tests:** marker URL with coordinates; search URL without; Chinese is URI-encoded; the taxi card falls back to the English name and sets the warning.
- [ ] **Step 3: Run** `npx vitest run tests/nav` → FAIL.
- [ ] **Step 4: Implement**, plus `src/i18n/ms.ts` with at least `noChineseName: 'Tiada nama Cina — tunjuk alamat kepada pemandu'`.
- [ ] **Step 5: Run** `npx vitest run tests/nav` → PASS.
- [ ] **Step 6: Commit** `git commit -am "nav: amap links and taxi card"`

---

### Task 4: Worker — snapshot API, FX proxy, static assets

**Files:**
- Create: `worker/index.ts`, `wrangler.jsonc`
- Test: `tests/worker/index.test.ts`

**Interfaces:**
- Consumes: `validateTrip` from Task 1.
- Produces the HTTP contract:
  - `GET /api/snapshot` → 200 with Trip JSON, or 404 if none. Header `Cache-Control: no-store`.
  - `PUT /api/snapshot` with body `{ baseVersion: number; trip: Trip }`:
    - 401 if the bearer token ≠ `env.PUBLISH_SECRET`
    - 409 `{ currentVersion }` if `baseVersion` ≠ the stored version (0 when empty)
    - 422 `{ errors }` if invalid
    - otherwise it stores the trip with `version = baseVersion + 1` and `publishedAt = now`, and returns 200 with the stored trip.
  - `GET /api/fx` → `{ rates: { MYR: number }, date: string }`. It is fetched from `https://api.frankfurter.dev/v1/latest?base=CNY&symbols=MYR` and cached in KV under `fx` for 6h. On upstream failure it returns the stale KV value, or 503.
  - Any other path goes to `env.ASSETS.fetch(request)`.
  - Exports `default { fetch(req: Request, env: Env): Promise<Response> }` with `interface Env { TRIP: KVNamespace; ASSETS: Fetcher; PUBLISH_SECRET: string }`.

- [ ] **Step 1: Verify the FX endpoint.** Run `curl -s "https://api.frankfurter.dev/v1/latest?base=CNY&symbols=MYR"` and confirm it returns `rates.MYR` as a number. If v1 has been retired, switch to the documented v2 equivalent (https://frankfurter.dev, checked 2026-12-16) and adjust the parser.
- [ ] **Step 2: Write failing tests.** Call `worker.fetch` directly with an in-memory fake `KVNamespace` (a `Map` with `get`/`put`) and stubs for `ASSETS` and global `fetch`. Cover: 401 for a wrong secret; 409 for a stale base; 422 for an invalid trip; 200 increments the version; FX is cached on the second call (upstream called once); FX returns stale data when upstream throws; unknown paths go to ASSETS.
- [ ] **Step 3: Run** `npx vitest run tests/worker` → FAIL.
- [ ] **Step 4: Implement.** In `wrangler.jsonc`: `main: "worker/index.ts"`, `assets: { directory: "./dist", binding: "ASSETS", not_found_handling: "single-page-application", run_worker_first: ["/api/*"] }`, and a `kv_namespaces` entry with binding `TRIP`. The secret is set via `wrangler secret put PUBLISH_SECRET` and is never committed.
- [ ] **Step 5: Run** `npx vitest run tests/worker` → PASS.
- [ ] **Step 6: Commit** `git commit -am "worker: snapshot api, fx proxy, assets"`

---

### Task 5: Client sync store, time helpers, offline shell

**Files:**
- Create: `src/sync/store.ts`, `src/sync/ticks.ts`, `src/time/today.ts`. Modify `vite.config.ts` (PWA).
- Test: `tests/sync/store.test.ts`, `tests/sync/ticks.test.ts`, `tests/time/today.test.ts`

**Interfaces:**
- Consumes: the HTTP contract from Task 4, and `validateTrip`.
- Produces:
  - `loadTrip(fetchFn, storage): Promise<{ trip: Trip | null; stale: boolean; cachedAt?: string }>`
    - On network success it validates and writes `storage['trip']` + `storage['tripCachedAt']`.
    - On failure or invalid data it returns the cache with `stale: true`.
  - Draft:
    - `getDraft(storage): Trip | null`
    - `saveDraft(storage, t: Trip): void`
    - `discardDraft(storage): void`
  - `publish(fetchFn, storage, draft: Trip, secret: string): Promise<{ ok: true; trip: Trip } | { ok: false; reason: 'auth' | 'conflict' | 'invalid' | 'offline'; detail?: unknown }>`
    - On success it clears the draft and updates the cache.
    - On failure it leaves the draft untouched.
  - Ticks:
    - `getTicks(storage, listName: 'checklist' | 'packing'): Set<string>`
    - `toggleTick(storage, listName, itemId): Set<string>`
  - Time:
    - `todayInChina(now: Date): string` returns `"YYYY-MM-DD"` via `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' })`.
    - `sortItems(items: Item[]): Item[]` puts timed items in ascending order, then untimed items in their original order.

- [ ] **Step 1: Write failing tests:**
  - `loadTrip` offline with a cache → `stale: true` and the cached trip.
  - `loadTrip` offline with no cache → `trip: null`.
  - `loadTrip` with invalid server JSON keeps the cache.
  - `publish` maps 401/409/422/network error to `auth`/`conflict`/`invalid`/`offline`, and the draft still exists after each failure.
  - `publish` success clears the draft.
  - Ticks persist per list.
  - `todayInChina(new Date('2027-01-04T17:30:00Z')) === '2027-01-05'`.
  - `sortItems` ordering.
- [ ] **Step 2: Run** `npx vitest run tests/sync tests/time` → FAIL.
- [ ] **Step 3: Implement.** Configure `vite-plugin-pwa` with `registerType: 'autoUpdate'`, precaching the build output, and a NetworkFirst runtime route for `/api/snapshot` (the store's `localStorage` cache remains the source of truth).
- [ ] **Step 4: Run** `npx vitest run tests/sync tests/time` → PASS.
- [ ] **Step 5: Commit** `git commit -am "client sync store, ticks, china time, pwa"`

---

### Task 6: App shell, theme, Overview and Day views

**Files:**
- Create: `src/ui/theme.css`, `src/ui/App.tsx`, `src/ui/views/Overview.tsx`, `src/ui/views/Day.tsx`, `src/ui/views/TaxiCard.tsx`. Extend `src/i18n/ms.ts`.
- Test: `tests/ui/overview.test.tsx`, `tests/ui/day.test.tsx`

**Interfaces:**
- Consumes: `loadTrip`, `sortItems`, `todayInChina`, `amapUrl`, `taxiCard`, `sampleTrip`.
- Produces:
  - Routes: `/` (Overview), `/hari/:date`, `/teksi/:dayDate/:itemId`, `/tempahan`, `/bajet`, `/senarai`, `/kecemasan`, `/edit`.
  - `<App initial={loadResult} />` renders the bottom nav: Perjalanan · Tempahan · Bajet · Senarai · Kecemasan. When `stale`, it shows a banner: `Kemas kini terakhir: {cachedAt}`.
  - Copy keys: `nav.*`, `overview.title = 'Gambaran Perjalanan'`, `day.openAmap = 'Buka di Amap'`, `day.taxi = 'Kad Teksi'`, `offline.banner`.

- [ ] **Step 1: Write failing tests:**
  - Overview lists both stops with `city` + `cityZh` and every day, grouped under its stop. Today's date is highlighted when within range.
  - Day view renders items in `sortItems` order. The Amap anchor `href` equals `amapUrl(place)`. Kad Teksi shows `big` in ≥ 48px text and shows the warning for the place with no `nameZh`.
  - The stale banner appears when `stale: true`.
- [ ] **Step 2: Run** `npx vitest run tests/ui` → FAIL.
- [ ] **Step 3: Implement.** Theme tokens come from Global Constraints. Use a paper background and chili-red headers; tea-green marks the active day. Add one small inline-SVG panda in the Overview header and opera-mask icons for item kinds (inline SVG, no image files).
- [ ] **Step 4: Run** `npx vitest run tests/ui` → PASS.
- [ ] **Step 5: Commit** `git commit -am "ui: shell, theme, overview, day, taxi card"`

---

### Task 7: Bookings and Emergency views

**Files:**
- Create: `src/ui/views/Bookings.tsx`, `src/ui/views/Emergency.tsx`
- Test: `tests/ui/bookings.test.tsx`, `tests/ui/emergency.test.tsx`

**Interfaces:**
- Consumes: `Trip.bookings`, `Trip.emergency`, `amapUrl`.

- [ ] **Step 1: Write failing tests:**
  - Bookings are grouped by `kind` and sorted by `at`. The reference number shows in a monospace style with a copy button (`navigator.clipboard.writeText` called with `ref`). A booking item linked from the Day view scrolls to `#booking-{id}`.
  - Emergency renders `tel:` links. It shows China's emergency numbers as built-in rows: Polis 110, Ambulans 120, Bomba 119. Verify these numbers against an official source during implementation and cite it in a code comment with the date.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -am "ui: bookings and emergency"`

---

### Task 8: Budget view

**Files:**
- Create: `src/ui/views/Budget.tsx`
- Test: `tests/ui/budget.test.tsx`

**Interfaces:**
- Consumes: `balances`, `settleUp`, `resolveRate`, `formatCny`, `formatMyr`.

- [ ] **Step 1: Write failing tests:**
  - The total is shown in CNY, plus MYR when the rate is non-null.
  - The rate source label: `live` → `Kadar hari ini`; `cache` → `Kadar tersimpan ({date})`.
  - With a `null` rate, no `RM` text appears anywhere.
  - Per-person balance rows, and settle-up rows as `{A} bayar {B} ¥x (RM y)`.
  - The expense list is newest first.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement**, fetching `/api/fx` through `resolveRate` on mount. **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -am "ui: budget with live fx and settle-up"`

---

### Task 9: Checklist and packing lists

**Files:**
- Create: `src/ui/views/Lists.tsx`
- Test: `tests/ui/lists.test.tsx`

**Interfaces:**
- Consumes: `getTicks`, `toggleTick`, `Trip.checklist`, `Trip.packing`.

- [ ] **Step 1: Write failing tests:**
  - Two tabs: Senarai Semak and Senarai Barang. Items are grouped by `group`, and the counter reads `{done}/{total}`.
  - Ticking persists across a re-render with the same storage.
  - A tick whose item id no longer exists in a newer snapshot is ignored by the counter.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -am "ui: per-device checklist and packing"`

---

### Task 10: Editor mode and publish

**Files:**
- Create: `src/ui/views/Editor.tsx`, `src/ui/editor/*.tsx` (forms for Stop, Day item, Booking, Expense, ListItem, EmergencyContact)
- Test: `tests/ui/editor.test.tsx`

**Interfaces:**
- Consumes: `getDraft`, `saveDraft`, `discardDraft`, `publish`, `validateTrip`.
- Behaviour:
  - `/edit` is not linked from the nav. On the first visit it asks for the publish secret (`localStorage['publishSecret']`).
  - Editing starts a draft from the current trip. Every change calls `saveDraft`.
  - A sticky bar shows `Draf belum diterbitkan` and the buttons `Terbitkan` / `Buang draf`.
  - The expense form takes a CNY amount as text (`"123.45"`) and converts it to integer fen. It rejects more than 2 decimals or values ≤ 0.

- [ ] **Step 1: Write failing tests:**
  - Adding an item creates a draft and the view shows the draft.
  - Publish errors map to Malay messages:
    - `auth` → `Kunci terbitan salah`
    - `conflict` → `Versi lebih baharu wujud — muat semula`
    - `invalid` → lists the errors
    - `offline` → `Tiada sambungan — draf disimpan`
  - The draft survives each error.
  - Success clears the bar.
  - The amount parser: `"100.01"` → 10001, `"1.234"` rejected, `"0"` rejected.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -am "ui: editor mode with draft and publish"`

---

### Task 11: Seed data, offline smoke test, deploy

**Files:**
- Create: `data/trip.seed.json`, `scripts/seed.ts`, `tests/e2e/smoke.spec.ts`, `README.md`

**Interfaces:**
- Consumes: everything above.

- [ ] **Step 1: Convert the owner's spreadsheet** into `data/trip.seed.json` by hand or with a throwaway script (no import feature ships). Fill `nameZh`/`addressZh` where known, and leave unknowns blank rather than guessing. Run `validateTrip` on it until it reports no errors.
- [ ] **Step 2: Write `scripts/seed.ts`**, which PUTs the seed with `baseVersion: 0` using `PUBLISH_SECRET` from the environment.
- [ ] **Step 3: Write the Playwright smoke test** against `wrangler dev`:
  - Load `/`, see the Overview.
  - Set the context offline and reload.
  - The Overview is still visible with the offline banner.
  - Open a day and confirm the Amap link `href` starts with `https://uri.amap.com/`.
  - Run with `npx playwright test --trace off` → PASS.
- [ ] **Step 4: Run the full suite** with `npm test` → all PASS. Run `npm run build` → no type errors.
- [ ] **Step 5: Deploy** (owner's Cloudflare account; needs the owner's go-ahead):
  - `wrangler kv namespace create TRIP` (put the id into `wrangler.jsonc`)
  - `wrangler secret put PUBLISH_SECRET`
  - `npm run deploy`
  - `PUBLISH_SECRET=… npx tsx scripts/seed.ts`
- [ ] **Step 6: README** (in Malay): how to open editor mode, publish, and what companions do (open the link once on Wi-Fi before flying so the offline cache is filled).
- [ ] **Step 7: Commit** `git commit -am "seed data, offline smoke test, deploy docs"`
