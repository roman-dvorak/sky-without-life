/**
 * Plugin pro zpracování Markdownu: k interním odkazům (začínajícím „/“)
 * přidá cestu, pod kterou web běží (např. „/sky-without-life“ na GitHub Pages).
 *
 * V obsahu tak stačí psát odkazy jako /cs/co-se-deje/ a fungují všude:
 * na vlastní doméně, na GitHub Pages i ve vývojovém serveru.
 * Týká se odkazů z Markdownu i vloženého HTML (<a href="/...">).
 */

/** @param {string} base  hodnota `base` z astro.config.mjs */
export function markdownBaseLinks(base) {
  const prefix = base.replace(/\/+$/, '');
  if (!prefix) return null;

  /** @param {unknown} href */
  const fix = (href) =>
    typeof href === 'string' && href.startsWith('/') && !href.startsWith('//') && !href.startsWith(`${prefix}/`)
      ? `${prefix}${href}`
      : href;

  return {
    name: 'base-links',
    element: {
      filter: ['a'],
      visit(node, ctx) {
        const href = node.properties?.href;
        const fixed = fix(href);
        if (fixed !== href) ctx.setProperty(node, 'href', fixed);
      },
    },
    raw(node, ctx) {
      const value = node.value.replace(/\b(href|src)="(\/(?!\/)[^"]*)"/g, (_, attr, path) => `${attr}="${fix(path)}"`);
      if (value !== node.value) ctx.setField(node, 'value', value);
    },
  };
}
