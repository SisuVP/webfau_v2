// Afegeix `X-Robots-Tag: noindex, nofollow` a l'entorn de test i als previews
// (test.cursadelfau.org, *.pages.dev...) sense bloquejar-los a robots.txt.
// El domini definitiu cursadelfau.cat queda indexable. Vegeu `_routes.json`
// perquè la funció només s'executi a les rutes HTML i no als fitxers estàtics.
import { haDePortarNoindex } from './_lib/noindex.js';

export async function onRequest(context) {
  const resposta = await context.next();
  const url = new URL(context.request.url);
  if (!haDePortarNoindex(url.hostname)) return resposta;
  const nova = new Response(resposta.body, resposta);
  nova.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return nova;
}
