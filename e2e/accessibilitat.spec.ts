import { test, expect } from '@playwright/test';
import { haDePortarNoindex } from '../functions/_lib/noindex.js';
import { onRequest } from '../functions/_middleware.js';

test('skip link: primer focus de teclat i salta al main', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');

  const skip = page.getByRole('link', { name: 'Salta al contingut' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await skip.press('Enter');

  await expect(page.locator('main#contingut')).toBeFocused();
});

test('contacte: el nom accessible inclou el text visible de cada targeta', async ({ page }) => {
  await page.goto('/pagina/contacte/');

  await expect(
    page.getByRole('link', { name: /Correu electrònic: info\.cursadelfau@gmail\.com/ }),
  ).toHaveAttribute('href', 'mailto:info.cursadelfau@gmail.com');
  await expect(page.getByRole('link', { name: /Facebook: CursaDelFau/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Instagram: @cursadelfau_org/ })).toBeVisible();
});

test('sense desbordament horitzontal a 320 px (legals) i 1024 px (footer)', async ({ page }) => {
  for (const ruta of ['/avis-legal/', '/privacitat/']) {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(ruta);
    const amplada = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(amplada, `${ruta} a 320 px`).toBeLessThanOrEqual(320);
  }

  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('/');
  const amplada = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(amplada, '/ a 1024 px').toBeLessThanOrEqual(1024);
});

test('resultats: el CSS de noscript és vàlid (sense backticks ni expressions)', async ({
  request,
}) => {
  const res = await request.get('/resultats/2025/');
  const html = await res.text();
  expect(html).toContain(
    '<noscript><style>[data-menu]{display:none}[data-event]{display:block!important}</style></noscript>',
  );
});

test('noindex: només el domini definitiu .cat és indexable', async () => {
  expect(haDePortarNoindex('test.cursadelfau.org')).toBe(true);
  expect(haDePortarNoindex('test.cursadelfau.cat')).toBe(true);
  expect(haDePortarNoindex('feat-branca.webfau-v2.pages.dev')).toBe(true);
  expect(haDePortarNoindex('cursadelfau.org')).toBe(true);
  expect(haDePortarNoindex('cursadelfau.cat')).toBe(false);
  expect(haDePortarNoindex('www.cursadelfau.cat')).toBe(false);

  const test = await onRequest({
    request: new Request('https://test.cursadelfau.org/'),
    next: async () => new Response('<html></html>', { headers: { 'content-security-policy': "default-src 'self'" } }),
  });
  expect(test.headers.get('x-robots-tag')).toBe('noindex, nofollow');
  expect(test.headers.get('content-security-policy')).toBe("default-src 'self'");

  const prod = await onRequest({
    request: new Request('https://cursadelfau.cat/'),
    next: async () => new Response('<html></html>'),
  });
  expect(prod.headers.get('x-robots-tag')).toBeNull();
});
