import { test, expect } from '@playwright/test';
import { escapaAtribut, origenEmbed, urlExternaSegura, urlIframePermesa } from '../src/lib/seguretat';

test('escapament d’atributs i validació d’URLs', () => {
  expect(escapaAtribut('Un "títol" <b>& \'x\'')).toBe('Un &quot;títol&quot; &lt;b&gt;&amp; &#39;x&#39;');

  expect(urlExternaSegura('https://example.com/ca')).toBe('https://example.com/ca');
  expect(urlExternaSegura('http://example.com/')).toBe('http://example.com/');
  expect(urlExternaSegura('javascript:alert(1)')).toBeNull();
  expect(urlExternaSegura('data:text/html,hola')).toBeNull();
  expect(urlExternaSegura('/ruta-relativa')).toBeNull();

  expect(urlIframePermesa('https://www.google.com/maps/d/u/0/embed?mid=1')).toContain('google.com');
  expect(urlIframePermesa('https://cronocheck.com/fau2026/form')).toContain('cronocheck.com');
  // Wikiloc ja no s'incrusta: el mapa del recorregut surt del GPX.
  expect(urlIframePermesa('https://es.wikiloc.com/wikiloc/spatialArtifacts.do?id=1')).toBeNull();
  expect(urlIframePermesa('http://www.google.com/maps/embed')).toBeNull();
  expect(urlIframePermesa('https://example.com/embed')).toBeNull();
  expect(urlIframePermesa('javascript:alert(1)')).toBeNull();

  expect(origenEmbed('https://www.google.com/maps/d/embed?mid=1')).toBe('Google Maps');
  expect(origenEmbed('https://cronocheck.com/fau2026/form')).toBe('CronoCheck');
  expect(origenEmbed('https://sportmaniacs.com/ca/races/cursa-del-fau-2026')).toBe('Sportmaniacs');
  expect(origenEmbed('javascript:alert(1)')).toBe('un servei extern');
});
