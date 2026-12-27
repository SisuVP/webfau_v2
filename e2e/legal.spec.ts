import { test, expect } from '@playwright/test';

const pagines = [
  { ruta: '/avis-legal/', titol: 'Avís legal', enllac: 'Avís legal' },
  { ruta: '/privacitat/', titol: 'Política de privacitat', enllac: 'Privacitat' },
  { ruta: '/cookies/', titol: 'Política de cookies', enllac: 'Cookies' },
];

test('pàgines legals amb URL pròpia i enllaçades des del footer de totes les pàgines', async ({
  page,
}) => {
  // Des d'una pàgina interior, no només la home.
  await page.goto('/resultats/');

  const legal = page.locator('footer').getByRole('navigation', { name: 'Legal' });
  await expect(legal.getByRole('link')).toHaveCount(3);

  for (const p of pagines) {
    const enllac = legal.getByRole('link', { name: p.enllac, exact: true });
    await expect(enllac).toBeVisible();
    await expect(enllac).toHaveAttribute('href', p.ruta);

    await enllac.click();
    await expect(page).toHaveURL(new RegExp(`${p.ruta.replace(/\//g, '\\/')}$`));
    await expect(page.getByRole('heading', { name: p.titol, level: 1 })).toBeVisible();
    await expect(page.getByText(/Esborrany\./)).toHaveCount(0);
    await expect(page.getByText(/Darrera actualització: desembre de 2026/i)).toBeVisible();
    await expect(page.locator('footer').getByRole('navigation', { name: 'Legal' }).getByRole('link')).toHaveCount(3);
  }
});

test('les polítiques identifiquen els tercers i com exercir els drets', async ({ page }) => {
  await page.goto('/privacitat/');
  const text = await page.locator('main').innerText();
  for (const tercer of [
    'Cloudflare',
    'CronoCheck',
    'Sportmaniacs',
    'Google Maps',
    'Wikiloc',
    'ICGC',
    'Facebook',
    'Instagram',
    'info@clubexcursionistamassanetenc.cat',
  ]) {
    expect(text).toContain(tercer);
  }
  expect(text).toMatch(/accés, la rectificació, la supressió/i);

  await page.goto('/cookies/');
  const textCookies = await page.locator('main').innerText();
  expect(textCookies).toContain('CronoCheck');
  expect(textCookies).toMatch(/Com gestionar les cookies/i);
});

test('avis de privacitat als punts de recollida de dades', async ({ page }) => {
  await page.goto('/inscripcions/');
  const enllacInscripcions = page.locator('main').getByRole('link', { name: /política de privacitat/i });
  await expect(enllacInscripcions).toHaveAttribute('href', '/privacitat/');
  await expect(enllacInscripcions).toBeVisible();

  await page.goto('/pagina/contacte/');
  const enllacContacte = page.locator('main').getByRole('link', { name: /política de privacitat/i });
  await expect(enllacContacte).toHaveAttribute('href', '/privacitat/');
  await expect(enllacContacte).toBeVisible();
});
