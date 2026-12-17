// Només el domini definitiu és indexable. La resta (entorn de test, previews
// *.pages.dev i dominis antics durant la migració) reben X-Robots-Tag.
const HOSTS_INDEXABLES = new Set(['cursadelfau.cat', 'www.cursadelfau.cat']);

/** @param {string} hostname */
export function haDePortarNoindex(hostname) {
  return !HOSTS_INDEXABLES.has(String(hostname).toLowerCase());
}
