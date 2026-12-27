import { test, expect } from '@playwright/test';

// Test de fum: la home carrega contingut real de Sanity i els enllaços clau funcionen.
test('home amb recorreguts i navegació', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: /més que una cursa de muntanya/i })).toBeVisible();

  // 3 recorreguts des de Sanity (targetes de la home)
  const links24 = page.locator('main a[href="/recorregut/cursa-del-fau-24-km/"]');
  await expect(links24.first()).toBeVisible();
  await expect(page.locator('main a[href="/recorregut/puja-i-baixa-18-km/"]').first()).toBeVisible();
  await expect(page.locator('main a[href="/recorregut/entre-aiguees-9-km/"]').first()).toBeVisible();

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

  // El menú no afegeix cap capa de fons pròpia ni cap línia superior: el fons
  // el posa el header i no hi ha separador entre la capçalera i el menú.
  const estils = await menu.evaluate((el) => {
    const s = getComputedStyle(el);
    const header = getComputedStyle(el.closest('header') as HTMLElement);
    return {
      menuBg: s.backgroundColor,
      menuBorderTop: s.borderTopWidth,
      headerBg: header.backgroundColor,
    };
  });
  expect(estils.menuBg).toBe('rgba(0, 0, 0, 0)');
  expect(estils.menuBorderTop).toBe('0px');
  expect(estils.headerBg).not.toBe('rgba(0, 0, 0, 0)');

  await expect(menu.getByRole('link', { name: 'Recorreguts', exact: true })).toHaveAttribute('href', '/#curses');
  // Al mòbil els recorreguts no són desplegable: enllaç directe a la secció.
  await expect(menu.getByRole('link', { name: /24 km/i })).toHaveCount(0);
  await expect(menu.getByRole('link', { name: 'El Fau', exact: true })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Maçanet de Cabrenys', exact: true })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Contacte', exact: true })).toBeVisible();
  await menu.getByRole('link', { name: 'Resultats', exact: true }).click();
  await expect(page).toHaveURL(/\/resultats\/\d{4}\/$/);
});

test('menú d’escriptori: desplegables de Recorreguts i La Cursa', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');

  const nav = page.getByRole('navigation', { name: 'Principal' });
  const enllacRecorreguts = nav.getByRole('link', { name: 'Recorreguts', exact: true });
  await expect(enllacRecorreguts).toBeVisible();
  await expect(enllacRecorreguts).toHaveAttribute('href', '/#curses');
  await enllacRecorreguts.hover();
  await expect(nav.getByRole('link', { name: 'Cursa del Fau 24 km' })).toBeVisible();
  await expect(nav.getByRole('link', { name: /18 km/i })).toHaveAttribute('href', '/recorregut/puja-i-baixa-18-km/');
  await expect(nav.getByRole('link', { name: 'Veure tots els recorreguts' })).toHaveCount(0);

  const botoLaCursa = nav.getByRole('button', { name: 'La Cursa', exact: true });
  await expect(botoLaCursa).toBeVisible();
  await botoLaCursa.hover();
  await expect(nav.getByRole('link', { name: 'Localitzacions', exact: true })).toHaveAttribute(
    'href',
    '/pagina/localitzacions/',
  );
  await expect(nav.getByRole('link', { name: 'El Fau', exact: true })).toHaveAttribute('href', '/pagina/el-fau/');
  await expect(nav.getByRole('link', { name: 'Maçanet de Cabrenys', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Preguntes freqüents', exact: true })).toHaveAttribute('href', '/faqs/');
  await expect(nav.getByRole('link', { name: 'Voluntaris', exact: true })).toHaveAttribute('href', '/voluntaris/');
  await expect(nav.getByRole('link', { name: 'Contacte', exact: true })).toHaveAttribute('href', '/pagina/contacte/');
  await expect(nav.locator('[data-dropdown]').nth(1).getByRole('link')).toHaveCount(6);
});

test('el peu de pàgina separa La cursa, Territori i Contacte', async ({ page }) => {
  await page.goto('/');
  const footer = page.locator('footer');

  const laCursa = footer.getByRole('navigation', { name: 'La cursa' });
  await expect(laCursa.getByRole('link', { name: 'Recorreguts', exact: true })).toHaveAttribute('href', '/#curses');
  await expect(laCursa.getByRole('link', { name: 'Resultats', exact: true })).toHaveAttribute(
    'href',
    /^\/resultats\/\d{4}\/$/,
  );
  await expect(laCursa.getByRole('link', { name: 'Imatges', exact: true })).toHaveAttribute(
    'href',
    /^\/imatges\/\d{4}\/$/,
  );
  await expect(laCursa.getByRole('link', { name: 'Preguntes freqüents', exact: true })).toHaveAttribute('href', '/faqs/');
  await expect(laCursa.getByRole('link', { name: 'Voluntaris', exact: true })).toHaveAttribute('href', '/voluntaris/');

  const territori = footer.getByRole('navigation', { name: 'Territori' });
  await expect(territori.getByRole('link')).toHaveCount(3);
  await expect(territori.getByRole('link', { name: 'Localitzacions', exact: true })).toHaveAttribute(
    'href',
    '/pagina/localitzacions/',
  );
  await expect(territori.getByRole('link', { name: 'Contacte', exact: true })).toHaveCount(0);

  const contacte = footer.getByRole('navigation', { name: 'Contacte' });
  await expect(contacte.getByRole('link', { name: 'info.cursadelfau@gmail.com' })).toHaveAttribute(
    'href',
    'mailto:info.cursadelfau@gmail.com',
  );
  await expect(contacte.getByRole('link', { name: 'Facebook' })).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(contacte.getByRole('link', { name: 'Totes les dades de contacte' })).toHaveAttribute(
    'href',
    '/pagina/contacte/',
  );
});

test('el menú i la home enllacen directament a la darrera edició', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Principal' });
  const resultats = nav.getByRole('link', { name: 'Resultats', exact: true });
  const imatges = nav.getByRole('link', { name: 'Imatges', exact: true });
  await expect(resultats).toHaveAttribute('href', /^\/resultats\/\d{4}\/$/);
  await expect(imatges).toHaveAttribute('href', /^\/imatges\/\d{4}\/$/);

  // Els índexs d'edicions segueixen existint i són accessibles des de les pàgines d'edició.
  await resultats.click();
  await expect(page).toHaveURL(/\/resultats\/\d{4}\/$/);
  await expect(page.getByRole('link', { name: '← Totes les edicions' })).toHaveAttribute('href', '/resultats/');
});
