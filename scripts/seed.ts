import { readFileSync } from 'node:fs';

const secret = process.env.PUBLISH_SECRET;
if (!secret) {
  console.error('PUBLISH_SECRET tidak ditetapkan (PUBLISH_SECRET is missing).');
  process.exit(1);
}
const base = process.env.SEED_URL ?? 'http://localhost:8787';
const trip = JSON.parse(readFileSync(new URL('../data/trip.seed.json', import.meta.url), 'utf8'));

const res = await fetch(`${base}/api/snapshot`, {
  method: 'PUT',
  headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}` },
  body: JSON.stringify({ baseVersion: 0, trip }),
});
if (res.status !== 200) {
  console.error(`Seed gagal: HTTP ${res.status} ${await res.text()}`);
  process.exit(1);
}
const stored = (await res.json()) as { version: number };
console.log(`Seed berjaya, versi ${stored.version}`);
