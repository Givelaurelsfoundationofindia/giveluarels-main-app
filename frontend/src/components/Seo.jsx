import React from 'react';
import { Helmet } from 'react-helmet-async';
import { SITE_URL, SITE_NAME, DEFAULT_OG_IMAGE, TWITTER_HANDLE } from '../seo/siteConfig';

// One shared place for every page's <title>/meta/canonical/OG/Twitter/JSON-LD
// so no page hand-rolls its own <head> tags inconsistently. This is a
// client-rendered CRA app (no server-side rendering) - Googlebot executes
// JS and reads these tags fine, but non-JS crawlers (link-preview bots for
// WhatsApp/Slack/etc., and search engines that don't render JS) only ever
// see the static tags baked into public/index.html. That static fallback is
// intentionally kept generic/accurate for the homepage; this component is
// what gives Google's *indexed* title/description/canonical per page.
//
// `path` must be the site-relative path this page is actually served at
// (e.g. '/about') - used to build the canonical + og:url.
// `jsonLd` is an object or array of objects to emit as <script type="application/ld+json">.
const Seo = ({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  noindex = false,
  jsonLd,
}) => {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const canonical = `${SITE_URL}${path}`;
  const schemas = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      <link rel="canonical" href={canonical} />
      <meta name="robots" content={noindex ? 'noindex, nofollow' : 'index, follow'} />

      {/* Open Graph */}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:url" content={canonical} />
      <meta property="og:type" content="website" />
      <meta property="og:image" content={image} />
      <meta property="og:locale" content="en_IN" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content={TWITTER_HANDLE} />
      <meta name="twitter:title" content={fullTitle} />
      {description && <meta name="twitter:description" content={description} />}
      <meta name="twitter:image" content={image} />

      {schemas.map((schema, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
};

export default Seo;
