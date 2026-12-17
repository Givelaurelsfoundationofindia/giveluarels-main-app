// Single source of truth for site-wide SEO facts, so canonical URLs, OG
// tags, and structured data all agree with each other instead of each page
// hardcoding its own copy of the domain/name/logo.
//
// Domain: the live site's own Contact Us / footer content states
// "https://www.givelaurelsfoundation.com" as its website (see
// ContactUs.jsx), so that's used as the canonical host here. The backend
// CORS allowlist (backend/src/app.js) accepts both www and non-www, so
// either resolves - if the non-www host turns out to be the one actually
// set as primary in DNS/hosting, change SITE_URL below (one place).
export const SITE_URL = 'https://www.givelaurelsfoundation.com';
export const SITE_NAME = 'Give Laurels Foundation of India';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/images/gtst-logo1.png`;
// Only the X/Twitter footer link (Footer.jsx) points at an actual specific
// handle - Instagram/LinkedIn/Facebook/YouTube there currently link to
// generic platform homepages (e.g. facebook.com/, instagram.com/?hl=en),
// not this organization's real profiles, so they're deliberately left out
// of `sameAs` below rather than guessed. Fix those footer links with real
// profile URLs, then add them here too.
export const TWITTER_HANDLE = '@givelaurels';

export const ORGANIZATION = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: SITE_NAME,
  alternateName: 'GTST+ Global Talent Scholarship Test',
  url: SITE_URL,
  logo: DEFAULT_OG_IMAGE,
  sameAs: [
    'https://x.com/givelaurels',
  ],
  // Real contact details as already published on the live Contact Us page
  // (ContactUs.jsx) - not invented for this file.
  contactPoint: [
    {
      '@type': 'ContactPoint',
      telephone: '+91-9347823942',
      contactType: 'customer service',
      email: 'info@givelaurelsfoundation.com',
      areaServed: 'IN',
      availableLanguage: ['English', 'Hindi', 'Telugu'],
    },
  ],
};

export const WEBSITE = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: SITE_URL,
};

// Builds a BreadcrumbList schema from an ordered list of { name, path }.
// `path` is site-relative ('/', '/gtst', ...) and gets resolved against
// SITE_URL so callers never have to repeat the domain.
export function breadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}
