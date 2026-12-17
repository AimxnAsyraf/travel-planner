# Chengdu Trip App — Design Spec

Date: 2026-12-16 · Status: confirmed by owner in an interview session

## Purpose

A phone-first web app for managing a multi-city China trip (based in Chengdu, January 2027) for a group of 5. One owner edits and publishes; the other 4 view it. The app replaces a partial spreadsheet itinerary.

## Users and access

| Role | Can do |
|---|---|
| Owner (1) | Everything, in a hidden editor mode on their phone. Publishes snapshots. Logs all expenses. |
| Companions (4) | View only. Tick their own checklist/packing items, which are saved on their own device. |

- Access is a plain public link with **no PIN or login**. Anyone with the link can view.
- Because the link is public, **no personal phone numbers or ID documents** go in the app.

## Delivery model

- **Snapshots, not live sync.** The owner edits a local draft and presses **Terbitkan** (Publish). Companions get the new version when they reload.
- **Offline-first.** Every phone caches the app shell and the last snapshot, and works with no signal.
- Expected connectivity: roaming / travel eSIM for everyone. Cloudflare says Pages is not available in mainland China (https://developers.cloudflare.com/china-network/faq/, page undated, checked 2026-12-16). Roaming traffic normally exits through the home carrier abroad, so the link is expected to load. That is an assumption, which is why the offline cache is a hard requirement.

## Hosting

- One **Cloudflare Worker with static assets** serves the app and a small API:
  - `GET /api/snapshot` returns the latest published trip JSON.
  - `PUT /api/snapshot` stores a new snapshot. It requires `Authorization: Bearer <PUBLISH_SECRET>` and a `baseVersion` matching the stored version.
  - `GET /api/fx` returns today's CNY→MYR rate, fetched from Frankfurter (https://api.frankfurter.dev, checked 2026-12-16) and cached for 6 hours.
- Storage: one Workers KV namespace.
- The publish secret is entered once in editor mode and stored only in the owner's phone `localStorage`.

## Language and look

- UI copy is in **Bahasa Melayu**. Every place also shows its **Chinese name** (and Chinese address when known).
- **Sichuan theme:** chili red `#C8102E`, teahouse green `#3E7C59`, warm paper background `#FBF6EE`, and ink text `#1F1A17`, with panda and opera-mask accents. Text must stay legible outdoors (contrast ≥ 4.5:1).

## Features

1. **Gambaran Perjalanan (home):** a full trip overview of every stop (city) and day at a glance. Tap a day to open it.
2. **Hari (day view):** a timeline of items with time, title, place, notes and a linked booking. Item kinds: `aktiviti`, `makan`, `pengangkutan`, `penginapan`.
3. **Navigation:** tapping a place opens **Amap only**. If the place has coordinates, the app uses a marker link; otherwise it uses a keyword search with the Chinese name and city. **Kad Teksi** is a full-screen view of the Chinese name and address, large enough to show a driver or paste into DiDi.
4. **Tempahan (bookings):** details only (kind, title, reference number, date/time, place, link, notes). No file uploads.
5. **Bajet (budget):**
   - Only the owner logs expenses (date, title, CNY amount, payer).
   - Every expense is split **equally among all 5**.
   - The view shows each person's balance and the minimal "who pays whom" transfers.
   - MYR values always use **today's live rate**, recalculated on every open. Offline, the app uses the last cached rate and shows its date. If it has never had a rate, it shows CNY only.
6. **Senarai Semak (pre-trip checklist) & Senarai Barang (packing list):** the owner publishes one shared list. Each person's ticks are stored **on their own device only**.
7. **Kecemasan (emergency):** hotels, the Malaysian embassy/consulate, and Chinese emergency numbers. No personal numbers.

## Data

- Seeded **once** from the owner's spreadsheet (a one-time conversion, not an import feature). After that, all editing happens in the app.
- The trip covers multiple cities, so there are several stops, several hotels and transfer legs.

## Out of scope

Live multi-user sync, companion logins, custom/unequal splits, document uploads, a language toggle, Google/Apple Maps, and a spreadsheet re-import.
