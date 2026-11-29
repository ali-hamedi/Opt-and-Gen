// The one setting for the URL path the public site is served under.
//
// GitHub Pages serves a project site at https://<owner>.github.io/<repository>/,
// so the default is the release repository's name, with its exact case. Set
// SITE_BASE to serve it elsewhere: "/" for a user site or a custom domain, or
// "/<other-name>/" for another repository. The Pages workflow passes the actual
// repository name, so a renamed repository still deploys under its own path.
//
// Used by the build (scripts/site.mjs), `npm run preview` (vite.config.ts), the
// browser suites' static servers and the artifact check.
export const DEFAULT_BASE = "/Opt-and-Gen/";

/** Validate a base path: it starts and ends with "/" and holds plain segments. */
export function siteBase(value = process.env.SITE_BASE) {
  const base = value || DEFAULT_BASE;
  if (!/^\/(?:[A-Za-z0-9._~-]+\/)*$/.test(base) || /(^|\/)\.\.?\//.test(base))
    throw Error(
      `SITE_BASE must start and end with "/" and contain only plain path segments, got ${JSON.stringify(base)}`,
    );
  return base;
}

export const SITE_BASE = siteBase();
