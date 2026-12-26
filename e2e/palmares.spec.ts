import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Palmarès i rànquing de podis: dades literals dels PDF, top 20 calculat,
// navegació, accessibilitat bàsica, sense JS i compatibilitat d'URL.

test('palmarès: edicions, excepcions i temps literals', async ({ page }) => {
  await page.goto('/palmares/');
  await expect(page.getByRole('heading', { name: /^palmarès$/i })).toBeVisible();

  const index = page.getByRole('navigation', { name: "Índex d'anys" });
  await expect(index.locator('a')).toHaveCount(19);
  await expect(index.getByRole('link', { name: '2008' })).toHaveAttribute('href', '#any-2008');
  await expect(index.getByRole('link', { name: '2026' })).toHaveAttribute('href', '#any-2026');

  // Primera i última edició
  await expect(page.locator('#any-2008')).toContainText('Toti Bes');
  await expect(page.locator('#any-2008')).toContainText('01:46:31');
  await expect(page.locator('#any-2026')).toContainText('Guillem Quadrado Bernal');
  await expect(page.locator('#any-2026')).toContainText('02:31:56');

  // 2017: 14 km i 8 km sense podis
  const ed2017 = page.locator('#any-2017');
  await expect(ed2017.getByRole('heading', { name: '14 km' })).toBeVisible();
  await expect(ed2017.getByRole('heading', { name: '8 km' })).toBeVisible();
  await expect(ed2017.getByText('—', { exact: true })).toHaveCount(2);

  // 2020: podi virtual i Volta a l’Arnera provisional
  const ed2020 = page.locator('#any-2020');
  await expect(ed2020.getByRole('table', { name: /Podi publicat/ })).toBeVisible();
  await expect(ed2020.getByRole('table', { name: /Volta a l’Arnera/ })).toBeVisible();
  await expect(ed2020).toContainText('Classificació provisional');
  await expect(ed2020).toContainText('Xavier Llorente');
  await expect(ed2020).toContainText('00:32:58');
  await expect(ed2020).toContainText('00:53:44');
  await expect(ed2020.getByText('Pendent', { exact: true })).toHaveCount(4);

  // 2021: posicions sense temps mostren un guió, no cap valor inventat
  const ed2021 = page.locator('#any-2021');
  const filaMasculina = ed2021.locator('table').filter({ hasText: '9 km' }).locator('tbody tr').first();
  const cellaJeremy = filaMasculina.locator('td').filter({ hasText: 'Jeremy Kieffel' });
  await expect(cellaJeremy).toContainText('—');
  await expect(cellaJeremy).not.toContainText(/\d{2}:\d{2}:\d{2}/);
});

test('rànquing: top 20, recomptes, ordre i detall com el PDF', async ({ page }) => {
  await page.goto('/ranking/');
  await expect(page.getByRole('heading', { name: /^rànquing de podis$/i })).toBeVisible();

  const taules = page.locator('main table');
  await expect(taules).toHaveCount(2);
  await expect(taules.nth(0).locator('tbody tr')).toHaveCount(20);
  await expect(taules.nth(1).locator('tbody tr')).toHaveCount(20);

  // Masculí: Miquel Cruz 8 i detall complet
  const primeraM = taules.nth(0).locator('tbody tr').first();
  await expect(primeraM.getByRole('rowheader', { name: 'Miquel Cruz' })).toBeVisible();
  await expect(primeraM).toContainText('8');
  await expect(primeraM).toContainText('2016 · 21 km · 1r');
  await expect(primeraM).toContainText('2026 · 18 km · 2n');

  // Tercer masculí: podi virtual 2020* sense distància
  const terceraM = taules.nth(0).locator('tbody tr').nth(2);
  await expect(terceraM).toContainText('Josep Manuel Garrote Arjona');
  await expect(terceraM).toContainText('2020* · 2n');

  // Femení: Alba Segura Golferichs 4 i podi virtual 2020*
  const primeraF = taules.nth(1).locator('tbody tr').first();
  await expect(primeraF.getByRole('rowheader', { name: 'Alba Segura Golferichs' })).toBeVisible();
  await expect(primeraF).toContainText('4');
  await expect(primeraF).toContainText('2020* · 1a');

  // Nota d'exclusió i límit top 20: Nerea Tenorio queda fora del top 20 femení
  await expect(page.getByText(/2020\* indica un podi de l’edició virtual sense distància assignada\./)).toBeVisible();
  await expect(page.getByText(/El recompte exclou els resultats provisionals de la Volta a l’Arnera/)).toBeVisible();
  await expect(taules.nth(1).getByRole('rowheader', { name: 'Nerea Tenorio' })).toHaveCount(0);
});

test('enllaços entre palmarès, rànquing, resultats i footer', async ({ page }) => {
  await page.goto('/palmares/');
  await page.locator('main').getByRole('link', { name: 'Rànquing de podis' }).click();
  await expect(page).toHaveURL(/\/ranking\/$/);

  await page.locator('main').getByRole('link', { name: 'Palmarès', exact: true }).click();
  await expect(page).toHaveURL(/\/palmares\/$/);

  const footer = page.getByRole('navigation', { name: 'La cursa' });
  await expect(footer.getByRole('link', { name: 'Palmarès', exact: true })).toHaveAttribute('href', '/palmares/');
  await expect(footer.getByRole('link', { name: 'Rànquing', exact: true })).toHaveAttribute('href', '/ranking/');

  await page.goto('/resultats/');
  await expect(page.getByRole('link', { name: 'Palmarès històric' })).toHaveAttribute('href', '/palmares/');
  await expect(page.getByRole('link', { name: 'rànquing de podis' })).toHaveAttribute('href', '/ranking/');

  await page.goto('/resultats/2026/');
  await expect(page.getByRole('link', { name: 'Palmarès històric' })).toHaveAttribute('href', '/palmares/');
  await expect(page.getByRole('link', { name: 'Rànquing de podis' })).toHaveAttribute('href', '/ranking/');
});

test('taules accessibles: caption, scope i capçaleres', async ({ page }) => {
  for (const ruta of ['/palmares/', '/ranking/']) {
    await page.goto(ruta);
    const taules = page.locator('main table');
    const n = await taules.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      const taula = taules.nth(i);
      await expect(taula.locator('caption')).not.toBeEmpty();
      await expect(taula.locator('thead th[scope="col"]').first()).toBeVisible();
      await expect(taula.locator('tbody th[scope="row"]').first()).toBeVisible();
    }
  }
});

test('mòbil: sense desbordament horitzontal de pàgina a 320 i 390 px', async ({ page }) => {
  for (const amplada of [320, 390]) {
    await page.setViewportSize({ width: amplada, height: 800 });
    for (const ruta of ['/palmares/', '/ranking/']) {
      await page.goto(ruta);
      const desborda = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(desborda, `${ruta} a ${amplada}px`).toBe(false);
    }
  }
});

test.describe('sense JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('el contingut és visible i navegable', async ({ page }) => {
    await page.goto('/palmares/');
    await expect(page.getByRole('heading', { name: /^palmarès$/i })).toBeVisible();
    await expect(page.locator('#any-2026')).toContainText('Guillem Quadrado Bernal');
    await page.getByRole('link', { name: 'Rànquing de podis' }).click();
    await expect(page).toHaveURL(/\/ranking\/$/);
    await expect(page.getByRole('rowheader', { name: 'Miquel Cruz' })).toBeVisible();
  });
});

test('pàgina antiga no es genera i el redirect 301 és a _redirects', async () => {
  expect(existsSync(resolve('dist/pagina/palmares/index.html'))).toBe(false);
  const redirects = readFileSync(resolve('public/_redirects'), 'utf8');
  expect(redirects).toMatch(/^\/pagina\/palmares\/\s+\/palmares\/\s+301$/m);
  expect(redirects).toMatch(/^\/pagina\/palmares\s+\/palmares\/\s+301$/m);
});
