/**
 * Country-aware link for the TBIPTV Xstream Amazon Appstore listing.
 *
 * Amazon has no single URL that picks the shopper's store. The same ASIN is
 * published on each Appstore marketplace, and the retail host has to match
 * the marketplace that country actually downloads apps from.
 *
 * Marketplace countries follow Amazon's Appstore table:
 * https://developer.amazon.com/docs/app-submission/distribute-your-app-internationally.html
 * and "Supported countries by marketplace":
 * https://www.amazon.com/gp/help/customer/display.html?nodeId=GG6HESXQN45DZQ8N
 *
 * Ireland is listed on Amazon.de. Fire TV (this app) routes Ireland there.
 * Switzerland and Luxembourg sit on more than one marketplace, so the
 * visitor's first Accept-Language picks among the marketplaces Amazon names.
 * Every other country uses Amazon.com, which is the Appstore for countries
 * without their own marketplace. A missing country stays on Amazon.co.uk,
 * the listing this site was given.
 */

export const TBIPTV_XSTREAM_ASIN = 'B0HPZJ7YWL';

/** Referral ref from the UK listing URL the site links to. */
export const AMAZON_APPSTORE_REF = 'mas_ty';

export const AMAZON_STORE_PATH = '/amazon';

const UK = 'amazon.co.uk';
const US = 'amazon.com';
const DE = 'amazon.de';
const FR = 'amazon.fr';
const IT = 'amazon.it';
const ES = 'amazon.es';

const COUNTRY_HOST: Record<string, string> = {
  GB: UK,
  UK: UK,
  GI: UK,
  GG: UK,
  IM: UK,
  JE: UK,

  DE: DE,
  AT: DE,
  LI: DE,
  NL: DE,
  FI: DE,
  IE: DE,

  FR: FR,
  MC: FR,
  BE: FR,

  IT: IT,
  VA: IT,
  SM: IT,

  ES: ES,
  AD: ES,
  PT: ES,

  CA: 'amazon.ca',
  MX: 'amazon.com.mx',
  BR: 'amazon.com.br',
  JP: 'amazon.co.jp',
  IN: 'amazon.in',
  AU: 'amazon.com.au',
  NZ: 'amazon.com.au',
  CX: 'amazon.com.au',
  CC: 'amazon.com.au',
  NF: 'amazon.com.au',
  CK: 'amazon.com.au',
  NU: 'amazon.com.au',
  TK: 'amazon.com.au',
  HM: 'amazon.com.au',
};

/** Geo vendors use these when the country is unknown, anonymous, or satellite. */
const UNKNOWN_COUNTRY = new Set(['', 'XX', 'T1', 'A1', 'A2', 'O1']);

function preferredLanguage(acceptLanguage: string | null | undefined): string | null {
  if (!acceptLanguage) return null;
  const tag = acceptLanguage.split(',')[0]?.split(';')[0]?.trim().toLowerCase() ?? '';
  const language = tag.split('-')[0];
  return language || null;
}

export function amazonAppstoreHostForCountry(
  country: string | null | undefined,
  acceptLanguage?: string | null,
): string {
  const code = (country ?? '').trim().toUpperCase();
  if (UNKNOWN_COUNTRY.has(code)) return UK;

  if (code === 'CH') {
    const language = preferredLanguage(acceptLanguage);
    if (language === 'fr') return FR;
    if (language === 'it') return IT;
    return DE;
  }

  if (code === 'LU') {
    return preferredLanguage(acceptLanguage) === 'fr' ? FR : DE;
  }

  return COUNTRY_HOST[code] ?? US;
}

export function amazonAppstoreProductUrl(host: string): string {
  return `https://www.${host}/gp/product/${TBIPTV_XSTREAM_ASIN}/ref=${AMAZON_APPSTORE_REF}`;
}

export function amazonStoreLocation(input: {
  countryHeader: string | null;
  countryQuery: string | null;
  acceptLanguage: string | null;
}): string {
  const query = input.countryQuery?.trim() ?? '';
  const country = /^[A-Za-z]{2}$/.test(query) ? query : input.countryHeader;
  const host = amazonAppstoreHostForCountry(country, input.acceptLanguage);
  return amazonAppstoreProductUrl(host);
}
