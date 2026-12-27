import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('pàgina de preguntes freqüents amb acordió i dades estructurades', async ({ page }) => {
  await page.goto('/faqs/');

  await expect(page.getByRole('heading', { name: 'Preguntes freqüents', level: 1 })).toBeVisible();

  const preguntes = page.locator('main details');
  await expect(preguntes.first()).toBeVisible();
  expect(await preguntes.count()).toBeGreaterThanOrEqual(5);

  // El primer bloc és un desplegable natiu que s'obre en clicar.
  const primera = preguntes.first();
  await expect(primera).not.toHaveAttribute('open', '');
  await primera.locator('summary').click();
  await expect(primera).toHaveAttribute('open', '');

  const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(jsonLd).toBeTruthy();
  const dades = JSON.parse(jsonLd ?? '{}');
  expect(dades['@type']).toBe('FAQPage');
  expect(Array.isArray(dades.mainEntity)).toBe(true);
  expect(dades.mainEntity.length).toBe(await preguntes.count());
  expect(dades.mainEntity[0].acceptedAnswer.text.length).toBeGreaterThan(20);
});

test('pàgina de voluntaris amb contingut i contacte', async ({ page }) => {
  await page.goto('/voluntaris/');

  await expect(page.getByRole('heading', { name: 'Voluntaris', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: /vols donar un cop de mà/i })).toBeVisible();
  const correu = page.getByRole('link', { name: /escriu-nos/i });
  await expect(correu).toHaveAttribute('href', /^mailto:info\.cursadelfau@gmail\.com/);
  await expect(page.locator('main').getByText(/voluntari/i).first()).toBeVisible();

  // L'antiga ruta /pagina/voluntaris/ queda redirigida a /voluntaris/.
  const redirects = readFileSync('public/_redirects', 'utf8');
  expect(redirects).toMatch(/\/pagina\/voluntaris\/\s+\/voluntaris\/\s+301/);
});
