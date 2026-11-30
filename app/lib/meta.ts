export const SITE_NAME = 'Fundr';
export const SITE_TAGLINE = 'Back the ideas you believe in';

export function pageMeta(title: string | null, description?: string) {
  const fullTitle = title ? `${title} · ${SITE_NAME}` : `${SITE_NAME}: ${SITE_TAGLINE}`;
  const desc =
    description ??
    'Fundr is a crowdfunding playground: discover small creative projects, pledge to the ones you love, and launch your own. Pledges are simulated, so no real money changes hands.';
  return [
    { title: fullTitle },
    { name: 'description', content: desc },
    { property: 'og:title', content: fullTitle },
    { property: 'og:description', content: desc },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ];
}
