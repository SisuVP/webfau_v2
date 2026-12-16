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

  // Selector segmentat de capa base: les opcions per comparar mapes, amb
  // satèl·lit per defecte.
  const selector = page.getByRole('group', { name: 'Capa base del mapa' });
  await expect(selector.getByRole('button')).toHaveCount(4);
  const botoSatelit = selector.getByRole('button', { name: 'Satèl·lit', exact: true });
  await expect(botoSatelit).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => peticions.some((u) => u.includes('mapa-base/wmts/orto/'))).toBe(true);
  await expect.poll(() => peticions.some((u) => u.includes('mapfactory/wmts/toponimia/'))).toBe(true);
  await expect(mapa.locator('img[src*="icc_mapesmultibase"]')).toHaveCount(0);

  // Cada capa alternativa demana les seves teseles i esborra les del satèl·lit.
  const altres: [string, string][] = [
    ['Topo', 'icc_mapesmultibase/noutm/wmts/topo/'],
    ['Estàndard', 'mapa-base/wmts/estandard/'],
    ['Simplificat', 'mapa-base/wmts/simplificat/'],
  ];
  for (const [nom, fragment] of altres) {
    const boto = selector.getByRole('button', { name: nom, exact: true });
    await boto.click();
    await expect(boto).toHaveAttribute('aria-pressed', 'true');
    await expect(botoSatelit).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => peticions.some((u) => u.includes(fragment))).toBe(true);
    await expect(mapa.locator('img[src*="mapa-base/wmts/orto/"]')).toHaveCount(0);
    await expect(mapa.locator('img[src*="mapfactory/wmts/toponimia/"]')).toHaveCount(0);
  }

  // En tornar al satèl·lit, l'ortofoto torna amb la toponímia.
  await botoSatelit.click();
  await expect(botoSatelit).toHaveAttribute('aria-pressed', 'true');
  await expect(mapa.locator('img[src*="mapa-base/wmts/orto/"]').first()).toBeAttached();

  // Atribució dins del mapa i enllaç a Wikiloc fora del mapa, ambdós segurs.
  const atribucio = page.getByRole('link', { name: '© ICGC' });
  await expect(atribucio).toHaveAttribute('href', 'https://www.icgc.cat/');
  await expect(atribucio).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(atribucio).toHaveAttribute('target', '_blank');
  const wikiloc = page.getByRole('link', { name: /Veure a Wikiloc/i });
  await expect(wikiloc).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(page.locator('iframe[src*="wikiloc"]')).toHaveCount(0);
  expect(peticionsWikiloc).toEqual([]);

  // La rodeta del ratolí fa zoom quan el cursor és sobre el mapa.
  const zoomInicial = await mapa.locator('.leaflet-tile-loaded').first().evaluate((img) => {
    const m = (img as HTMLImageElement).src.match(/\/(?:MON3857NW|GRID3857|CAT3857)\/(\d+)\//);
    return m ? Number(m[1]) : 0;
  });
  const caixa = await mapa.boundingBox();
  if (!caixa) throw new Error('El mapa no té caixa');
  await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
  await page.mouse.wheel(0, -400);
  await expect
    .poll(async () =>
      mapa.locator('.leaflet-tile').first().evaluate((img) => {
        const m = (img as HTMLImageElement).src.match(/\/(?:MON3857NW|GRID3857|CAT3857)\/(\d+)\//);
        return m ? Number(m[1]) : 0;
      })
    )
    .toBeGreaterThan(zoomInicial);

  // El header fix (z-50) ha de quedar per sobre dels controls del mapa
  // (selector i atribució, z-900 dins del context aïllat del contenidor).
  await page.evaluate(() => {
    const contenidor = document.querySelector('[data-mapa-contenidor]') as HTMLElement;
    const top = contenidor.getBoundingClientRect().top;
    window.scrollBy(0, top - 10);
  });
  const capaSuperior = await page.evaluate(() => {
    const header = document.querySelector('header') as HTMLElement;
    const grup = document.querySelector('[data-mapa-contenidor] [role="group"]') as HTMLElement;
    const r = grup.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const el = document.elementFromPoint(x, y);
    return {
      topGrup: Math.round(r.top),
      headerBottom: Math.round(header.getBoundingClientRect().bottom),
      sobreHeader: Boolean(el?.closest('header')),
      sobreSelector: Boolean(el?.closest('[role="group"]')),
    };
  });
  expect(capaSuperior.topGrup).toBeLessThan(capaSuperior.headerBottom);
  expect(capaSuperior.sobreHeader).toBe(true);
  expect(capaSuperior.sobreSelector).toBe(false);

  // El GPX segueix disponible.
  await expect(page.getByRole('link', { name: /Descarrega el track/i })).toBeVisible();
});
