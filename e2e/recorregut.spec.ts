import { test, expect } from '@playwright/test';

// El mapa dels recorreguts es dibuixa amb Leaflet a partir del GPX de Sanity.
// Abans era un iframe de Wikiloc que afegia 29 peticions en 17 dominis.
test('mapa propi del recorregut: track del GPX i cap petició a Wikiloc', async ({ page }) => {
  const peticionsWikiloc: string[] = [];
  page.on('request', (r) => {
    try {
      if (new URL(r.url()).hostname.endsWith('wikiloc.com')) peticionsWikiloc.push(r.url());
    } catch {
      // URL no absoluta (data:, blob:): no ens interessa
    }
  });

  await page.goto('/recorregut/cursa-del-fau-24-km/');

  const mapa = page.locator('[data-mapa]');
  await expect(mapa).toBeVisible();
  await expect(mapa).toHaveAttribute('role', 'region');
  await expect(mapa).toHaveAttribute('aria-label', /Mapa del recorregut/);
  await expect(mapa).toHaveAttribute('tabindex', '0');

  // Leaflet dibuixa el track dins del pane d'overlays i carrega teseles.
  await expect(mapa.locator('path.leaflet-interactive').first()).toBeAttached({ timeout: 15000 });
  await expect(mapa.locator('.leaflet-tile-pane img').first()).toBeAttached();
  await expect(mapa.locator('.leaflet-tooltip.mapa-etiqueta')).toHaveCount(1);

  // Ni iframe incrustat ni cap petició al domini de Wikiloc.
  await expect(page.locator('iframe[src*="wikiloc"]')).toHaveCount(0);
  expect(peticionsWikiloc).toEqual([]);

  // El GPX i l'enllaç extern segueixen disponibles.
  await expect(page.getByRole('link', { name: /Descarrega el track/i })).toBeVisible();
  await expect(page.getByRole('link', { name: /Wikiloc/i }).first()).toHaveAttribute('rel', 'noopener noreferrer');
});
