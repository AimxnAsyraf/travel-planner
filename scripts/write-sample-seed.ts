import { writeFileSync } from 'node:fs';
import { sampleTrip } from '../src/model/sample';
import { validateTrip } from '../src/model/validate';

const r = validateTrip(sampleTrip);
if (!r.ok) {
  console.error(r.errors);
  process.exit(1);
}
writeFileSync('data/trip.seed.json', JSON.stringify(sampleTrip, null, 2) + '\n');
console.log('wrote data/trip.seed.json');
