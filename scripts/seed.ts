import { readFileSync } from 'node:fs';

const base = process.env.SEED_URL ?? 'http://localhost:8787';
const trip = JSON.parse(readFileSync(new URL('../data/trip.seed.json', import.meta.url), 'utf8'));

const res = await fetch(`${base}/api/snapshot`, {
  method: 'PUT',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ baseVersion: 0, trip }),
});
if (res.status !== 200) {
  console.error(`Seed gagal: HTTP ${res.status} ${await res.text()}`);
  process.exit(1);
}
const stored = (await res.json()) as { version: number };
console.log(`Seed berjaya, versi ${stored.version}`);
