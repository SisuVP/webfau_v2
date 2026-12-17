import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test('public/_headers: Permissions-Policy i CSP enforcing sense unsafe-inline a script-src', () => {
  const headers = readFileSync('public/_headers', 'utf8');

  expect(headers).toMatch(/Permissions-Policy: camera=\(\), microphone=\(\), geolocation=\(\)/);
  expect(headers).toMatch(/Strict-Transport-Security: max-age=63072000/);
  expect(headers).toMatch(/X-Frame-Options: SAMEORIGIN/);
  expect(headers).toMatch(/X-Content-Type-Options: nosniff/);
  expect(headers).toMatch(/Referrer-Policy: strict-origin-when-cross-origin/);
  expect(headers).not.toContain('Content-Security-Policy-Report-Only:');

  const csp = headers.match(/Content-Security-Policy: ([^\n]+)/)?.[1] ?? '';
  expect(csp).toBeTruthy();
  const scriptSrc = csp.match(/script-src ([^;]+)/)?.[1] ?? '';
  expect(scriptSrc).toContain("'self'");
  expect(scriptSrc).toContain('https://static.cloudflareinsights.com');
  expect(scriptSrc).not.toContain("'unsafe-inline'");
  expect(scriptSrc).not.toContain("'unsafe-eval'");
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("base-uri 'self'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("frame-ancestors 'self'");
  expect(csp).toContain("form-action 'self'");
  expect(csp).toContain('https://cdn.sanity.io');
  expect(csp).toContain('https://geoserveis.icgc.cat');
  expect(csp).toContain('https://tilemaps.icgc.cat');
  expect(csp).toContain('https://cronocheck.com');
  expect(csp).toContain('https://sportmaniacs.com');
  expect(csp).toContain('https://www.google.com');
  expect(csp).toContain('https://cloudflareinsights.com');
});

test('el build no té scripts executables inline (només dades JSON-LD/JSON)', () => {
  const htmls = walk('dist').filter((f) => f.endsWith('.html'));
  expect(htmls.length).toBeGreaterThan(10);
  for (const fitxer of htmls) {
    const html = readFileSync(fitxer, 'utf8');
    for (const m of html.matchAll(/<script([^>]*)>/g)) {
      const attrs = m[1];
      if (/\bsrc=/.test(attrs)) continue;
      expect(attrs, `script inline executable a ${fitxer}`).toMatch(
        /type="application\/(?:ld\+)?json"/,
      );
    }
  }
});
