/**
 * Cesta na webu včetně základu, pod kterým web běží.
 * withBase('/cs/') → '/cs/' na vlastní doméně, '/sky-without-life/cs/' na GitHub Pages.
 */
export function withBase(path: string): string {
  return `${import.meta.env.BASE_URL.replace(/\/+$/, '')}${path}`;
}
