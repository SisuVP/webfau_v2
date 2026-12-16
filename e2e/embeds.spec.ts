import { test, expect } from '@playwright/test';

// El formulari d'inscripcions de CronoCheck s'incrusta directament, sense
// façana ni clic previ, però amb els mateixos atributs de seguretat.
test('inscripcions: el formulari de CronoCheck es carrega directament', async ({ page }) => {
  await page.goto('/pagina/inscripcions/');

  await expect(page.locator('[data-facana-embed]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Carrega el formulari' })).toHaveCount(0);

  const iframe = page.locator('iframe[title="Inscripcions"]');
  await expect(iframe).toBeVisible();
  await expect(iframe).toHaveAttribute('src', /^https:\/\/cronocheck\.com\//);
  await expect(iframe).toHaveAttribute('sandbox', /allow-scripts/);
  await expect(iframe).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
  await expect(iframe).toHaveAttribute('loading', 'lazy');
  await expect(iframe).toHaveAttribute('height', '480');
});
