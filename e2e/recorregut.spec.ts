import { test, expect } from '@playwright/test';

// El mapa dels recorreguts es dibuixa amb Leaflet a partir del GPX de Sanity.
// Abans era un iframe de Wikiloc que afegia 29 peticions en 17 dominis.
test('mapa propi del recorregut: track del GPX, capes ICGC i cap petició a Wikiloc', async ({ page }) => {
  const peticionsWikiloc: string[] = [];
  const peticions: string[] = [];
  page.on('request', (r) => {
    const url = r.url();
    try {
      if (new URL(url).hostname.endsWith('wikiloc.com')) peticionsWikiloc.push(url);
    } catch {
      // URL no absoluta (data:, blob:): no ens interessa
    }
    peticions.push(url);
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

  // Selector de capa base amb les quatre opcions; satèl·lit per defecte.
  const radios = mapa.locator('.leaflet-control-layers-base input[type="radio"]');
  await expect(radios).toHaveCount(4);
  await expect(page.getByRole('radio', { name: 'Satèl·lit', exact: true })).toBeChecked();
  await expect.poll(() => peticions.some((u) => u.includes('mapa-base/wmts/orto/'))).toBe(true);
  await expect.poll(() => peticions.some((u) => u.includes('mapfactory/wmts/toponimia/'))).toBe(true);
  await expect(mapa.locator('img[src*="mapfactory/wmts/topo_suau/"]')).toHaveCount(0);

  // En canviar a cadascuna de les altres capes es demanen les seves teseles i
  // s'eliminen les de la capa anterior.
  const canvis: [string, string][] = [
    ['Topogràfic', 'icc_mapesmultibase/noutm/wmts/topo/'],
    ['Satèl·lit augmentada', 'mapfactory/wmts/orto_augmentada/'],
    ['Topogràfic suau', 'mapfactory/wmts/topo_suau/'],
  ];
  for (const [nom, fragment] of canvis) {
    await page.getByRole('radio', { name: nom, exact: true }).check();
    await expect.poll(() => peticions.some((u) => u.includes(fragment))).toBe(true);
    await expect(mapa.locator('img[src*="mapa-base/wmts/orto/"]')).toHaveCount(0);
  }

  // En tornar al satèl·lit, la toponímia torna a acompanyar l'ortofoto.
  await page.getByRole('radio', { name: 'Satèl·lit', exact: true }).check();
  await expect(mapa.locator('img[src*="mapa-base/wmts/orto/"]').first()).toBeAttached();

  // Ni iframe incrustat ni cap petició al domini de Wikiloc.
  await expect(page.locator('iframe[src*="wikiloc"]')).toHaveCount(0);
  expect(peticionsWikiloc).toEqual([]);

  // El GPX i l'enllaç extern segueixen disponibles.
  await expect(page.getByRole('link', { name: /Descarrega el track/i })).toBeVisible();
  await expect(page.getByRole('link', { name: /Wikiloc/i }).first()).toHaveAttribute('rel', 'noopener noreferrer');
});
