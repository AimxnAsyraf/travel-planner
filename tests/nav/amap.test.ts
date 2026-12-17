import { describe, it, expect } from 'vitest';
import { amapUrl, taxiCard } from '../../src/nav/amap';
import { ms } from '../../src/i18n/ms';
import type { Place } from '../../src/model/types';

const full: Place = { name: 'Panda Base', nameZh: '大熊猫繁育研究基地', addressZh: '成都市成华区外北熊猫大道1375号', city: 'Chengdu', cityZh: '成都', lng: 104.14, lat: 30.73 };

describe('amapUrl', () => {
  it('uses the marker URL with coordinates', () => {
    expect(amapUrl(full)).toBe(
      `https://uri.amap.com/marker?position=104.14,30.73&name=${encodeURIComponent('大熊猫繁育研究基地')}&coordinate=gaode&callnative=1&src=chengdu-trip`,
    );
  });
  it('falls back to keyword search without coordinates', () => {
    const { lng, lat, ...p } = full;
    expect(amapUrl(p)).toBe(
      `https://uri.amap.com/search?keyword=${encodeURIComponent('大熊猫繁育研究基地')}&city=${encodeURIComponent('成都')}&callnative=1&src=chengdu-trip`,
    );
  });
  it('URI-encodes Chinese and uses English name/city when Chinese is missing', () => {
    const url = amapUrl({ name: 'Hot Pot & Co', city: 'Chengdu' });
    expect(url).toContain('keyword=Hot%20Pot%20%26%20Co');
    expect(url).toContain('city=Chengdu');
    expect(amapUrl(full)).not.toMatch(/[\u4e00-\u9fff]/);
  });
});

describe('empty-string Chinese fields', () => {
  it('amapUrl falls back to English name and city', () => {
    const url = amapUrl({ name: 'Mystery Cafe', nameZh: '', city: 'Chengdu', cityZh: '' });
    expect(url).toContain('keyword=Mystery%20Cafe');
    expect(url).toContain('city=Chengdu');
  });
  it('taxiCard shows English name, warns, and omits empty address', () => {
    const c = taxiCard({ name: 'Mystery Cafe', nameZh: '', addressZh: '', city: 'Chengdu' });
    expect(c).toEqual({ big: 'Mystery Cafe', warning: ms.noChineseName });
  });
});

describe('taxiCard', () => {
  it('shows Chinese name and address', () => {
    expect(taxiCard(full)).toEqual({ big: full.nameZh, small: full.addressZh });
  });
  it('falls back to English name with a warning', () => {
    const c = taxiCard({ name: 'Mystery Cafe', city: 'Chengdu' });
    expect(c.big).toBe('Mystery Cafe');
    expect(c.warning).toBe(ms.noChineseName);
    expect(c.small).toBeUndefined();
  });
});

describe('non-finite coordinates (I1)', () => {
  it('falls back to keyword search when lng/lat are null or NaN', () => {
    for (const [lng, lat] of [[null, null], [NaN, 30.7], [104.1, undefined]] as const) {
      const url = amapUrl({ ...full, lng, lat } as unknown as Place);
      expect(url.startsWith('https://uri.amap.com/search?')).toBe(true);
      expect(url).not.toContain('null');
      expect(url).not.toContain('NaN');
    }
  });
});
