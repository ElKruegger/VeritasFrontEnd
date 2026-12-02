// Content Security Policy: tells the browser where this site's pages may
// load scripts, styles, images and fonts from, and what they may never do.
// It is the second line of defence against injected HTML (XSS); the first is
// React, which escapes everything it renders.
//
// Even if a script were injected, this policy keeps it from loading code
// from another site, sending data out (fetch, images and forms only reach
// this site), framing the page or changing its base URL.
//
// Inline scripts are allowed ('unsafe-inline'): Next.js writes each page's
// data into inline scripts, whose content (so any hash) differs per page.
// The strict alternative, a per-request nonce, needs every page rendered
// per request and is incompatible with the Cache Components prerendering
// this site uses (node_modules/next/dist/docs/01-app/02-guides/
// content-security-policy.md). A production build was checked with a
// report-only strict policy: inline scripts were the only violations.

type Directives = Record<string, string[]>;

// Hosts product photos come from; the same list as `images` in next.config.ts.
const IMAGE_HOSTS = ["https://*.supabase.co", "https://placehold.co"];

export function contentSecurityPolicy({ isDev }: { isDev: boolean }): string {
  const directives: Directives = {
    "default-src": ["'self'"],
    // In development React also uses eval() to rebuild server error stacks.
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(isDev ? ["'unsafe-eval'"] : []),
    ],
    // style="" attributes from React and next/image.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", ...IMAGE_HOSTS],
    "font-src": ["'self'"],
    // The browser only talks to this site: /api/* is proxied to the API.
    // Paying is a page change to Stripe, not a request from this page.
    "connect-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
    // Locally the site is plain http; upgrading would break it.
    ...(isDev ? {} : { "upgrade-insecure-requests": [] }),
  };

  return Object.entries(directives)
    .map(([name, sources]) => [name, ...sources].join(" "))
    .join("; ");
}
