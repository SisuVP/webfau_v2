import { test, expect } from '@playwright/test';

// Resultats: índex d'edicions, pàgina per any, menú de distàncies, pestanyes,
// cerca, paginació i enllaços directes. Depèn de les dades reals de Sanity
// (edició 2025 amb els events informats).

test('índex de resultats enllaça a cada edició sense taules', async ({ page }) => {
  await page.goto('/resultats/');
  await expect(page.getByRole('heading', { name: /^resultats$/i })).toBeVisible();
  await expect(page.getByRole('link', { name: /edició 2025/i })).toHaveAttribute(
    'href',
    '/resultats/2025/',
  );
  // L'índex no ha de contenir cap classificació
  await expect(page.locator('table')).toHaveCount(0);

  // Text introductori amb espais correctes entre text i enllaços
  const intro = page.locator('main p').filter({ hasText: /També pots consultar/ });
  await expect(intro).toContainText('i el rànquing de podis.');
  await expect(intro).not.toContainText('elrànquing');
});

test('cursor coherent: controls amb mà i any actual amb fletxa', async ({ page }) => {
  await page.goto('/resultats/2025/');

  // Botons (distàncies, pestanyes, paginació) mostren la mà.
  await expect(page.locator('[data-tria]').first()).toHaveCSS('cursor', 'pointer');
  await expect(page.locator('[role="tab"]').first()).toHaveCSS('cursor', 'pointer');

  // L'any actual no és interactiu: res de cursor de selecció de text.
  await expect(page.locator('span[aria-current="page"]')).toHaveCSS('cursor', 'default');

  // Paginació desactivada: no convida a clicar.
  await page.locator('[data-tria]').first().click();
  const anterior = page.locator('[data-anterior]').first();
  await expect(anterior).toBeDisabled();
  await expect(anterior).toHaveCSS('cursor', 'not-allowed');
});

test('edició: menú de distàncies, pestanyes, cerca i paginació', async ({ page }) => {
  await page.goto('/resultats/2025/');
  await expect(page.getByRole('heading', { name: /resultats 2025/i })).toBeVisible();

  const edicio = page.locator('[data-edicio="2025"]');
  await expect(edicio).toBeVisible();

  // Menú visible, taules amagades
  const boto24 = edicio.getByRole('button', { name: /24 km.*arribats a meta/i });
  await expect(boto24).toBeVisible();
  const event24 = edicio.locator('[data-event="24 km"]');
  await expect(event24).toBeHidden();

  // Obrir distància: menú s'amaga, taula es mostra
  await boto24.click();
  await expect(edicio.locator('[data-menu]')).toBeHidden();
  await expect(event24).toBeVisible();
  await expect(event24.getByRole('tab', { name: 'General' })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  // Paginació: 25 files visibles per pàgina (:visible ignora panells ocults)
  const files = event24.locator('tbody tr[data-nom]:visible');
  await expect(files).toHaveCount(25);
  await expect(event24.locator('[data-paginador]')).toContainText(/pàgina 1 de/i);
  // La general només té una taula (la de l'HTML) i el total de pàgines quadra
  const general = event24.locator('div[data-panel="general"]');
  await expect(general.locator('table')).toHaveCount(1);
  const totalGeneral = await general.locator('tbody tr[data-nom]').count();
  await expect(event24.locator('[data-paginador]')).toContainText(
    new RegExp(`de ${Math.ceil(totalGeneral / 25)}(?![0-9])`, 'i'),
  );

  await event24.getByRole('button', { name: /següent/i }).click();
  await expect(event24.locator('[data-paginador]')).toContainText(/pàgina 2 de/i);

  // Columna Pos. gèn.: el 1r de la general 2025 (Elies Ballester) és 1r masculí
  await expect(general.getByRole('columnheader', { name: 'Pos. gèn.' })).toBeVisible();
  await expect(general.locator('tbody tr[data-nom]').first()).toContainText('1 M');

  // Cerca per nom
  await event24.locator('[data-cerca]').fill('ballester');
  await expect(event24.locator('tbody tr[data-nom]:visible')).toHaveCount(1);

  // Cerca insensible a accents: "cortes" troba "CORTÉS"
  await event24.locator('[data-cerca]').fill('cortes');
  await expect(event24.locator('tbody tr[data-nom]:visible')).toHaveCount(1);
  await expect(event24.locator('tbody tr[data-nom]:visible').first()).toContainText(/cortés/i);

  // Tornar al menú
  await event24.getByRole('button', { name: /distàncies/i }).click();
  await expect(edicio.locator('[data-menu]')).toBeVisible();
  await expect(event24).toBeHidden();
});

test('pestanyes: la categoria es construeix sota demanda i funciona amb teclat', async ({
  page,
}) => {
  await page.goto('/resultats/2025/?dist=24km');
  const event24 = page.locator('[data-event="24 km"]');
  await expect(event24).toBeVisible();

  // Masculina encara no és al DOM
  const panelMasc = event24.locator('div[data-panel="masculina"]');
  await expect(panelMasc.locator('table')).toHaveCount(0);

  const tabGeneral = event24.getByRole('tab', { name: 'Classificació General' });
  const tabMasc = event24.getByRole('tab', { name: 'Classificació Masculina' });
  await tabGeneral.focus();
  await page.keyboard.press('ArrowRight');

  await expect(tabMasc).toBeFocused();
  await expect(tabMasc).toHaveAttribute('aria-selected', 'true');
  await expect(tabGeneral).toHaveAttribute('aria-selected', 'false');
  await expect(panelMasc).toBeVisible();
  await expect(panelMasc.locator('table')).toHaveCount(1);
  await expect(panelMasc.locator('tbody tr[data-nom]:visible')).toHaveCount(25);

  // Home torna a la primera pestanya
  await page.keyboard.press('Home');
  await expect(tabGeneral).toHaveAttribute('aria-selected', 'true');
});

test('enllaç directe amb distància i categoria', async ({ page }) => {
  await page.goto('/resultats/2025/?dist=24km&cat=femenina');
  const event24 = page.locator('[data-event="24 km"]');
  await expect(event24).toBeVisible();
  await expect(page.locator('[data-menu]')).toBeHidden();
  const tabFem = event24.getByRole('tab', { name: 'Classificació Femenina' });
  await expect(tabFem).toHaveAttribute('aria-selected', 'true');
  await expect(event24.locator('div[data-panel="femenina"]')).toBeVisible();
  await expect(event24.locator('div[data-panel="femenina"] table')).toHaveCount(1);
});

test('enllaç antic amb anchor #edicio-YYYY', async ({ page }) => {
  await page.goto('/resultats/#edicio-2025');
  await expect(page).toHaveURL(/\/resultats\/2025\/$/);
  await expect(page.getByRole('heading', { name: /resultats 2025/i })).toBeVisible();
});

test('edició sense classificacions en línia no mostra taules', async ({ page }) => {
  await page.goto('/resultats/2021/');
  await expect(page.getByRole('heading', { name: /resultats 2021/i })).toBeVisible();
  await expect(page.locator('table')).toHaveCount(0);

  // Espai correcte entre el text i l'enllaç a les fotos
  await expect(page.locator('main')).toContainText(/Pots consultar les fotos de l'edició\./);
  await expect(page.locator('main')).not.toContainText("consultar lesfotos");
});
