import { test, expect } from '@playwright/test';

// Localitzacions: mapa propi com els recorreguts (Leaflet + ICGC) amb els
// punts del Google My Maps, sense iframe ni peticions a Google.
test('localitzacions: mapa propi amb els punts del My Maps i text normal', async ({ page }) => {
  const peticionsGoogle: string[] = [];
  const peticions: string[] = [];
  page.on('request', (r) => {
    const url = r.url();
    peticions.push(url);
    try {
      const host = new URL(url).hostname;
      if (host === 'google.com' || host.endsWith('.google.com')) peticionsGoogle.push(url);
    } catch {
      // URL no absoluta (data:, blob:): no ens interessa
    }
  });

  await page.goto('/pagina/localitzacions/');

  // El paràgraf de Sanity es veu com la resta de textos, no en monoespaiat.
  await expect(page.locator('.richtext code')).toHaveCount(0);
  await expect(page.getByText(/Aquí trobaràs les localitzacions/)).toBeVisible();

  // Cap iframe ni peticions a Google: el mapa és propi.
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(peticionsGoogle).toEqual([]);

  const mapa = page.locator('[data-mapa-punts]');
  await expect(mapa).toBeVisible();
  await expect(mapa).toHaveAttribute('role', 'region');
  await expect(mapa).toHaveAttribute('tabindex', '0');
  await expect(mapa.locator('.leaflet-marker-icon.mapa-icona-icon')).toHaveCount(5);
  // Els marcadors que se superposen es separen en la vista inicial perquè
  // siguin objectius tàctils accessibles.
  const solapats = await mapa.locator('.leaflet-marker-icon.mapa-icona-icon').evaluateAll((els) => {
    const caixes = els.map((el) => el.getBoundingClientRect());
    let total = 0;
    for (let i = 0; i < caixes.length; i++) {
      for (let j = i + 1; j < caixes.length; j++) {
        const a = caixes[i];
        const b = caixes[j];
        if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) total++;
      }
    }
    return total;
  });
  expect(solapats).toBe(0);
  await expect.poll(() => peticions.some((u) => u.includes('mapa-base/wmts/orto/'))).toBe(true);
  await expect.poll(() => peticions.some((u) => u.includes('mapfactory/wmts/toponimia/'))).toBe(true);

  // Llegenda amb icones i els punts del Google My Maps: el punt «Cursa del
  // Fau» es mostra com a recollida de dorsals del dia de la cursa (Camp de
  // Futbol) i el de «Recollida de dorsals» com la Seu del CEM el dia abans.
  // L'ordre fa que Aparcament quedi a la primera fila i les dues recollides
  // de costat a la segona.
  const llegenda = page.locator('[data-mapa-punts-contenidor] ul li');
  await expect(llegenda).toHaveCount(5);
  await expect(llegenda.nth(0)).toContainText('Sortida - Arribada');
  await expect(llegenda.nth(1)).toContainText('Aparcament');
  await expect(llegenda.nth(2)).toContainText('Recollida de dorsals · dia abans');
  await expect(llegenda.nth(2)).toContainText('Seu del CEM');
  await expect(llegenda.nth(3)).toContainText('Recollida de dorsals · dia de la cursa');
  await expect(llegenda.nth(3)).toContainText('Camp de Futbol');
  await expect(llegenda.nth(4)).toContainText('Dutxes');
  await expect(llegenda.filter({ hasText: /^Cursa del Fau$/ })).toHaveCount(0);
  await expect(llegenda.locator('svg')).toHaveCount(5);

  // Selector de capa com als recorreguts: Mapa i Satèl·lit (per defecte).
  const selector = page.getByRole('group', { name: 'Capa base del mapa' });
  await expect(selector.getByRole('button')).toHaveCount(2);
  const botoMapa = selector.getByRole('button', { name: 'Mapa', exact: true });
  const botoSatelit = selector.getByRole('button', { name: 'Satèl·lit', exact: true });
  await expect(botoSatelit).toHaveAttribute('aria-pressed', 'true');
  await botoMapa.click();
  await expect(botoMapa).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => peticions.some((u) => u.includes('mapa-base/wmts/simplificat/'))).toBe(true);
  await expect(mapa.locator('img[src*="mapa-base/wmts/orto/"]')).toHaveCount(0);
  await botoSatelit.click();
  await expect(mapa.locator('img[src*="mapa-base/wmts/orto/"]').first()).toBeAttached();

  // Enllaç a Google Maps com a acció secundària.
  const enllac = page.getByRole('link', { name: /Obre a Google Maps/i });
  await expect(enllac).toHaveAttribute('target', '_blank');
  await expect(enllac).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(enllac).toHaveAttribute('href', /google\.com\/maps\/d\/u\/0\/embed\?mid=/);
});
