/** @jest-environment node */

import { describe, expect, it } from '@jest/globals';
import { NextRequest } from 'next/server';
import { GET } from '@/app/amazon/route';
import {
  AMAZON_STORE_PATH,
  amazonAppstoreProductUrl,
  amazonStoreLocation,
  TBIPTV_XSTREAM_ASIN,
} from '@/app/lib/amazon-appstore';

const UK_LISTING = `https://www.amazon.co.uk/gp/product/${TBIPTV_XSTREAM_ASIN}/ref=mas_ty`;

function location(country: string | null, acceptLanguage: string | null = null): string {
  return amazonStoreLocation({
    countryHeader: country,
    countryQuery: null,
    acceptLanguage,
  });
}

describe('amazon store link', () => {
  it('keeps the UK product path and ref the site was given', () => {
    expect(AMAZON_STORE_PATH).toBe('/amazon');
    expect(amazonAppstoreProductUrl('amazon.co.uk')).toBe(UK_LISTING);
    expect(location(null)).toBe(UK_LISTING);
    expect(location('')).toBe(UK_LISTING);
    expect(location('XX')).toBe(UK_LISTING);
  });

  it('sends each Appstore country to that marketplace', () => {
    expect(location('GB')).toBe(UK_LISTING);
    expect(location('uk')).toBe(UK_LISTING);
    expect(location('JE')).toContain('amazon.co.uk');
    expect(location('DE')).toContain('www.amazon.de/');
    expect(location('NL')).toContain('www.amazon.de/');
    expect(location('IE')).toContain('www.amazon.de/');
    expect(location('FR')).toContain('www.amazon.fr/');
    expect(location('BE')).toContain('www.amazon.fr/');
    expect(location('IT')).toContain('www.amazon.it/');
    expect(location('ES')).toContain('www.amazon.es/');
    expect(location('PT')).toContain('www.amazon.es/');
    expect(location('CA')).toContain('www.amazon.ca/');
    expect(location('MX')).toContain('www.amazon.com.mx/');
    expect(location('BR')).toContain('www.amazon.com.br/');
    expect(location('JP')).toContain('www.amazon.co.jp/');
    expect(location('IN')).toContain('www.amazon.in/');
    expect(location('AU')).toContain('www.amazon.com.au/');
    expect(location('NZ')).toContain('www.amazon.com.au/');
    expect(location('US')).toContain('www.amazon.com/');
    expect(location('PL')).toContain('www.amazon.com/');
    expect(location('SE')).toContain('www.amazon.com/');
  });

  it('uses language only where Amazon lists more than one marketplace', () => {
    expect(location('CH', 'fr-CH,fr;q=0.9')).toContain('www.amazon.fr/');
    expect(location('CH', 'it-CH')).toContain('www.amazon.it/');
    expect(location('CH', 'de-CH')).toContain('www.amazon.de/');
    expect(location('CH', null)).toContain('www.amazon.de/');
    expect(location('LU', 'fr-LU')).toContain('www.amazon.fr/');
    expect(location('LU', 'de-LU')).toContain('www.amazon.de/');
    expect(location('DE', 'fr-FR')).toContain('www.amazon.de/');
  });

  it('lets a two-letter country query override the geo header', () => {
    expect(
      amazonStoreLocation({
        countryHeader: 'GB',
        countryQuery: 'ca',
        acceptLanguage: null,
      }),
    ).toContain('www.amazon.ca/');
    expect(
      amazonStoreLocation({
        countryHeader: 'GB',
        countryQuery: 'https://evil.example',
        acceptLanguage: null,
      }),
    ).toBe(UK_LISTING);
  });

  it('redirects /amazon without caching one country for everyone', async () => {
    const response = await GET(
      new NextRequest('https://www.easalesltd.co.uk/amazon', {
        headers: { 'x-vercel-ip-country': 'MX', 'accept-language': 'es-MX' },
      }),
    );
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(
      `https://www.amazon.com.mx/gp/product/${TBIPTV_XSTREAM_ASIN}/ref=mas_ty`,
    );
    expect(response.headers.get('cache-control')).toContain('no-store');
  });
});
