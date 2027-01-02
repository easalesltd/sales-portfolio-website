import { NextRequest, NextResponse } from 'next/server';
import { amazonStoreLocation } from '@/app/lib/amazon-appstore';

export const dynamic = 'force-dynamic';

export function GET(request: NextRequest) {
  const location = amazonStoreLocation({
    countryHeader:
      request.headers.get('x-vercel-ip-country') ?? request.headers.get('cf-ipcountry'),
    countryQuery: request.nextUrl.searchParams.get('country'),
    acceptLanguage: request.headers.get('accept-language'),
  });

  const response = NextResponse.redirect(location, 302);
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Vary', 'x-vercel-ip-country, Accept-Language');
  return response;
}
