import { test, expect } from '@playwright/test';

// Imatges: mateixa estructura que resultats (índex d'edicions + pàgina per any).
test('imatges: índex per edicions sense miniatures i pàgina de galeries', async ({ page }) => {
  await page.goto('/imatges/');

  await expect(page.getByRole('heading', { name: 'Imatges', exact: true })).toBeVisible();
  const targetes = page.locator('main ul > li > a');
  await expect(targetes).toHaveCount(6);
  await expect(targetes.first()).toHaveAttribute('href', '/imatges/2026/');
  await expect(targetes.first()).toContainText('Darrera edició');
  await expect(targetes.first()).toContainText('12 galeries de fotos');
  // L'índex no descarrega cap miniatura de galeria.
  await expect(page.locator('main img')).toHaveCount(0);

  await targetes.first().click();
  await expect(page).toHaveURL(/\/imatges\/2026\/$/);
  await expect(page.getByRole('heading', { name: 'Imatges 2026' })).toBeVisible();
  await expect(page.getByRole('link', { name: '← Totes les edicions' })).toHaveAttribute('href', '/imatges/');

  const galeries = page.locator('main ul > li');
  await expect(galeries).toHaveCount(12);
  const primera = galeries.first().locator('a');
  await expect(primera).toHaveAttribute('target', '_blank');
  await expect(primera).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(galeries.first().locator('img')).toBeVisible();

  const nav = page.getByRole('navigation', { name: 'Altres edicions' });
  await expect(nav.locator('[aria-current="page"]')).toHaveText('2026');
  await expect(nav.getByRole('link', { name: '2025', exact: true })).toHaveAttribute('href', '/imatges/2025/');
});

test('imatges: l’enllaç antic /imatges/#imatges-2025 redirigeix a l’edició', async ({ page }) => {
  await page.goto('/imatges/#imatges-2025');
  await expect(page).toHaveURL(/\/imatges\/2025\/$/);
  await expect(page.getByRole('heading', { name: 'Imatges 2025' })).toBeVisible();
});
