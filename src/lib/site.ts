/**
 * The one public address of Atternis Life. When a custom domain becomes the primary address,
 * change it here and in the Sitemap line of public/robots.txt.
 */
export const SITE_URL = "https://lifeecho-memory-garden.lovable.app";

/** Paths listed for search engines. */
export const PUBLIC_PATHS = ["/", "/about", "/auth"] as const;

export function siteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
