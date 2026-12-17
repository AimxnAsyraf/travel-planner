import type { Place } from '../model/types';
import { ms } from '../i18n/ms';

// Verified against Amap URI API docs on 2026-12-17:
//  - https://lbs.amap.com/api/uri-api/guide/mobile-web/point : marker takes
//    position=lon,lat, name, src, coordinate=gaode, callnative=1.
//  - https://lbs.amap.com/api/uri-api/guide/search/search : search takes
//    keyword (required), city, src, callnative (center/view optional).
const SRC = 'chengdu-trip';
const enc = encodeURIComponent;

// Treat empty strings (blank spreadsheet cells) as absent.
const zhOr = (zh: string | undefined, fallback: string): string => zh || fallback;

export function amapUrl(p: Place): string {
  const name = enc(zhOr(p.nameZh, p.name));
  if (Number.isFinite(p.lng) && Number.isFinite(p.lat)) {
    return `https://uri.amap.com/marker?position=${p.lng},${p.lat}&name=${name}&coordinate=gaode&callnative=1&src=${SRC}`;
  }
  return `https://uri.amap.com/search?keyword=${name}&city=${enc(zhOr(p.cityZh, p.city))}&callnative=1&src=${SRC}`;
}

export function taxiCard(p: Place): { big: string; small?: string; warning?: string } {
  const card: { big: string; small?: string; warning?: string } = { big: zhOr(p.nameZh, p.name) };
  if (p.addressZh) card.small = p.addressZh;
  if (!p.nameZh) card.warning = ms.noChineseName;
  return card;
}
