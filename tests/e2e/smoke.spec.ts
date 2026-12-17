import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test.beforeAll(async ({ request }) => {
  const trip = JSON.parse(readFileSync('data/trip.seed.json', 'utf8'));
  const res = await request.put('/api/snapshot', {
    headers: { authorization: 'Bearer dev-secret' },
    data: { baseVersion: 0, trip },
  });
  expect([200, 409]).toContain(res.status());
});

test('loads, works offline, and links to Amap', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByText('Gambaran Perjalanan')).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Gambaran Perjalanan')).toBeVisible();
  await expect(page.getByText(/Kemas kini terakhir/)).toBeVisible();

  await page.locator('a.day-row').first().click();
  const amap = page.locator('a[href^="https://uri.amap.com/"]').first();
  await expect(amap).toBeVisible();
  expect(await amap.getAttribute('href')).toMatch(/^https:\/\/uri\.amap\.com\//);
});
