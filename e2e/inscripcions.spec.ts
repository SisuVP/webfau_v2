import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { estatInscripcions, formataDataCursa, formataDataHora } from '../src/lib/inscripcions';

const URL_CRONO = 'https://cronocheck.com/fau2027/form';

test('estat de les inscripcions segons dates, zona horària i config', () => {
  // Oberta dins del període
  const oberta = estatInscripcions(
    {
      any: 2027,
      data: '2027-08-08',
      inscripcionsUrl: URL_CRONO,
      inscripcionsInici: '2026-01-01T00:00:00+01:00',
      inscripcionsFi: '2027-07-31T23:59:00+02:00',
    },
    new Date('2026-01-15T12:00:00Z'),
  );
  expect(oberta.estat).toBe('oberta');
  expect(oberta.url).toBe(URL_CRONO);
  expect(oberta.embedUrl).toBe(URL_CRONO);

  // Encara no oberta
  const propera = estatInscripcions(
    {
      data: '2027-08-08',
      inscripcionsUrl: URL_CRONO,
      inscripcionsInici: '2026-01-10T10:00:00+01:00',
      inscripcionsFi: '2026-07-31T23:59:00+02:00',
    },
    new Date('2025-12-31T12:00:00Z'),
  );
  expect(propera.estat).toBe('propera');

  // Zona horària: 1 minut abans/després de l'obertura a Europa/Madrid
  const abans = estatInscripcions(
    { inscripcionsUrl: URL_CRONO, inscripcionsInici: '2026-01-10T10:00:00+01:00' },
    new Date('2026-01-10T08:59:00Z'),
  );
  const despres = estatInscripcions(
    { inscripcionsUrl: URL_CRONO, inscripcionsInici: '2026-01-10T10:00:00+01:00' },
    new Date('2026-01-10T09:01:00Z'),
  );
  expect(abans.estat).toBe('propera');
  expect(despres.estat).toBe('oberta');

  // Tancada
  const tancada = estatInscripcions(
    {
      data: '2027-08-08',
      inscripcionsUrl: URL_CRONO,
      inscripcionsInici: '2026-01-01T00:00:00+01:00',
      inscripcionsFi: '2026-07-31T23:59:00+02:00',
    },
    new Date('2026-08-01T12:00:00Z'),
  );
  expect(tancada.estat).toBe('tancada');

  // Cursa passada (té prioritat sobre les dates d'inscripció)
  const passada = estatInscripcions(
    {
      data: '2026-08-09',
      inscripcionsUrl: URL_CRONO,
      inscripcionsInici: '2026-01-01T00:00:00+01:00',
      inscripcionsFi: '2027-07-31T23:59:00+02:00',
    },
    new Date('2026-12-17T12:00:00Z'),
  );
  expect(passada.estat).toBe('cursa-passada');

  // Sense configuració o URL invàlida: no s'inventa cap estat
  expect(estatInscripcions({}, new Date('2026-12-17T12:00:00Z')).estat).toBe('desconegut');
  expect(
    estatInscripcions({ inscripcionsUrl: URL_CRONO }, new Date('2026-12-17T12:00:00Z')).estat,
  ).toBe('desconegut');

  // Amb data d'inici futura però encara sense URL, ja s'anuncia com a propera
  const datesSenseUrl = estatInscripcions(
    { data: '2027-08-08', inscripcionsInici: '2027-03-01T00:00:00+01:00' },
    new Date('2026-12-27T12:00:00Z'),
  );
  expect(datesSenseUrl.estat).toBe('propera');
  expect(datesSenseUrl.url).toBeNull();
  expect(
    estatInscripcions({ inscripcionsUrl: 'http://cronocheck.com/form', inscripcionsInici: '2026-01-01T00:00:00Z' })
      .url,
  ).toBeNull();
  expect(
    estatInscripcions({ inscripcionsUrl: 'javascript:alert(1)', inscripcionsInici: '2026-01-01T00:00:00Z' })
      .estat,
  ).toBe('desconegut');
});

test('format de dates de cursa i inscripcions', () => {
  expect(formataDataCursa('2027-08-08')).toMatch(/8.*agost.*2027/i);
  expect(formataDataCursa(null)).toBe('');
  expect(formataDataHora(new Date('2026-01-10T09:00:00Z'))).toMatch(/2026/);
  expect(formataDataHora(new Date('2027-03-01T00:00:00+01:00'))).toBe('1 de març del 2027');
  expect(formataDataHora(null)).toBe('');
});

test('pàgina d’inscripcions: estat coherent, formulari només si està oberta i redirect antic', async ({
  page,
}) => {
  await page.goto('/inscripcions/');
  await expect(page.getByRole('heading', { name: /^Inscripcions/, level: 1 })).toBeVisible();

  const panell = page.locator('[data-estat]');
  await expect(panell).toBeVisible();
  const estat = await panell.getAttribute('data-estat');
  expect(['oberta', 'propera', 'tancada', 'cursa-passada', 'desconegut']).toContain(estat);

  if (estat === 'oberta') {
    await expect(page.locator('iframe[title^="Inscripcions"]')).toBeVisible();
  } else {
    await expect(page.locator('iframe')).toHaveCount(0);
  }

  if (estat === 'cursa-passada') {
    await expect(panell.getByRole('link', { name: 'Resultats', exact: true })).toHaveAttribute(
      'href',
      /^\/resultats\/\d{4}\/$/,
    );
    await expect(panell.getByRole('link', { name: 'Imatges', exact: true })).toHaveAttribute(
      'href',
      /^\/imatges\/\d{4}\/$/,
    );
  }

  await expect(page.locator('main').getByRole('link', { name: /política de privacitat/i })).toHaveAttribute(
    'href',
    '/privacitat/',
  );

  const redirects = readFileSync('public/_redirects', 'utf8');
  expect(redirects).toMatch(/\/pagina\/inscripcions\/\s+\/inscripcions\/\s+301/);
});

test('fitxa de recorregut i home: data, preu de referència i CTA segons l’estat', async ({ page }) => {
  await page.goto('/inscripcions/');
  const estat = await page.locator('[data-estat]').getAttribute('data-estat');

  await page.goto('/recorregut/cursa-del-fau-24-km/');
  const mainRec = page.locator('main');
  await expect(mainRec.locator('dt', { hasText: /^Data$/ })).toBeVisible();
  await expect(mainRec.locator('dt', { hasText: /^Preu de referència$/ })).toBeVisible();

  if (estat === 'cursa-passada') {
    await expect(mainRec.getByRole('link', { name: "Inscriu-t'hi" })).toHaveCount(0);
    await expect(mainRec.getByRole('link', { name: 'Resultats', exact: true })).toHaveAttribute(
      'href',
      /^\/resultats\/\d{4}\/$/,
    );
    await expect(mainRec.getByRole('link', { name: 'Imatges', exact: true })).toHaveAttribute(
      'href',
      /^\/imatges\/\d{4}\/$/,
    );
  } else if (estat === 'oberta') {
    await expect(mainRec.getByRole('link', { name: "Inscriu-t'hi" })).toHaveAttribute('href', '/inscripcions/');
  } else {
    await expect(mainRec.getByRole('link', { name: "Informació d'inscripcions" })).toHaveAttribute(
      'href',
      '/inscripcions/',
    );
  }

  await page.goto('/');
  const mainHome = page.locator('main');
  if (estat === 'cursa-passada') {
    await expect(mainHome.getByRole('link', { name: "Inscriu-t'hi" })).toHaveCount(0);
  } else if (estat === 'oberta') {
    await expect(mainHome.getByRole('link', { name: "Inscriu-t'hi" })).toBeVisible();
  } else {
    await expect(mainHome.getByRole('link', { name: "Informació d'inscripcions" })).toBeVisible();
  }
});
