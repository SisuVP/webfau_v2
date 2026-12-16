import { test, expect } from '@playwright/test';

// Façana click-to-load dels iframes de tercers: el DOM inicial no conté cap
// iframe i l'embed només es crea i es carrega després del clic al botó.
const casos = [
  {
    nom: 'Google Maps',
    ruta: '/pagina/localitzacions/',
    boto: 'Mostra el mapa',
    titol: 'Localitzacions',
    src: /^https:\/\/www\.google\.com\/maps\//,
    alcada: '480',
  },
  {
    nom: 'CronoCheck',
    ruta: '/pagina/inscripcions/',
    boto: 'Carrega el formulari',
    titol: 'Inscripcions',
    src: /^https:\/\/cronocheck\.com\//,
    alcada: '480',
  },
];

for (const c of casos) {
  test(`façana click-to-load: ${c.nom}`, async ({ page }) => {
    await page.goto(c.ruta);

    // Cap iframe al DOM inicial.
    await expect(page.locator('iframe')).toHaveCount(0);

    const facana = page.locator('[data-facana-embed]');
    await expect(facana).toHaveAttribute('data-estat', 'inicial');
    const boto = facana.getByRole('button', { name: c.boto });
    await expect(boto).toBeVisible();
    await expect(boto).toBeEnabled();

    const enllac = facana.getByRole('link', { name: /Obre-ho en una pestanya nova/i });
    await expect(enllac).toHaveAttribute('href', /^https:\/\//);
    await expect(enllac).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(enllac).toHaveAttribute('target', '_blank');

    // En clicar es crea l'iframe amb els atributs de seguretat i es carrega.
    await boto.click();
    const iframe = page.locator(`iframe[title="${c.titol}"]`);
    await expect(iframe).toBeVisible();
    await expect(iframe).toHaveAttribute('src', c.src);
    await expect(iframe).toHaveAttribute('sandbox', /allow-scripts/);
    await expect(iframe).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    await expect(iframe).toHaveAttribute('loading', 'lazy');
    await expect(iframe).toHaveAttribute('height', c.alcada);
    await expect(facana).toHaveAttribute('data-estat', 'carregat', { timeout: 20000 });
    await expect(facana).not.toHaveAttribute('aria-busy', 'true');
    await expect(facana.getByRole('status')).toHaveText(/Contingut carregat/);
  });
}
