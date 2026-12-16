import { test, expect } from '@playwright/test';

// Test de fum: la home carrega contingut real de Sanity i els enllaços clau funcionen.
test('home amb recorreguts i navegació', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: /més que una cursa de muntanya/i })).toBeVisible();

  // 3 recorreguts des de Sanity (hero + targetes)
  const links24 = page.locator('a[href="/recorregut/cursa-del-fau-24-km/"]');
  await expect(links24.first()).toBeVisible();
  await expect(page.locator('a[href="/recorregut/puja-i-baixa-18-km/"]').first()).toBeVisible();
  await expect(page.locator('a[href="/recorregut/entre-aiguees-9-km/"]').first()).toBeVisible();

  // Cap marcador de contingut pendent
  await expect(page.getByText(/pendent d'omplir/i)).toHaveCount(0);
  await expect(page.getByText(/dades de mostra/i)).toHaveCount(0);

  // Fitxa d'un recorregut amb fitxa tècnica i mapa
  await links24.first().click();
  await expect(page.getByRole('heading', { name: /cursa del fau 24 km/i })).toBeVisible();
  await expect(page.getByText(/fitxa tècnica/i)).toBeVisible();
  await expect(page.locator('[data-mapa]')).toBeVisible();
  await expect(page.getByRole('heading', { name: /perfil/i })).toBeVisible();
  const gpx = page.getByRole('link', { name: /descarrega el track \(gpx\)/i });
  await expect(gpx).toBeVisible();
  await expect(gpx).toHaveAttribute('href', /\.gpx\?dl=cursa-del-fau-24-km\.gpx$/);
});

test('menú mòbil amb el mateix fons translúcid que la capçalera', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');

  const boto = page.locator('#menu-btn');
  await expect(boto).toBeVisible();
  await boto.click();

  const menu = page.locator('#menu-mobil');
  await expect(menu).toBeVisible();
  await expect(boto).toHaveAttribute('aria-expanded', 'true');

  // El menú no afegeix cap capa de fons pròpia: el fons el posa el header.
  const estils = await menu.evaluate((el) => {
    const s = getComputedStyle(el);
    const header = getComputedStyle(el.closest('header') as HTMLElement);
    return { menuBg: s.backgroundColor, headerBg: header.backgroundColor };
  });
  expect(estils.menuBg).toBe('rgba(0, 0, 0, 0)');
  expect(estils.headerBg).not.toBe('rgba(0, 0, 0, 0)');

  await menu.getByRole('link', { name: 'Resultats', exact: true }).click();
  await expect(page).toHaveURL(/\/resultats\/$/);
});
