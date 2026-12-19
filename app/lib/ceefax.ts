export const CEEFAX_STORAGE_KEY = 'eas-ceefax';
export const CEEFAX_EVENT = 'eas-ceefax';
export const OPEN_SALES_AGENT_DASH_EVENT = 'eas-open-sales-agent-dash';

const PAGE_BY_PATH: Record<string, string> = {
  '/': '100',
  '/about': '101',
  '/what-is-a-sales-agent': '102',
  '/blog': '103',
  '/recipes': '104',
  '/contact': '105',
  '/about/contact': '105',
  '/faq': '106',
  '/partner-brands': '200',
  '/display-solutions': '300',
  '/display-solutions/bespoke-confectionery-displays': '301',
  '/temporary-rep-cover': '302',
  '/privacy': '800',
  '/cookies': '801',
  '/site-index': '888',
};

export function isCeefaxExcludedPath(pathname: string): boolean {
  return pathname === '/p' || pathname.startsWith('/p/');
}

export function ceefaxPageNumber(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (PAGE_BY_PATH[path]) return PAGE_BY_PATH[path];
  if (path.startsWith('/companies/')) return '201';
  if (path.startsWith('/blog/')) return '103';
  if (path.startsWith('/recipes/')) return '104';
  if (path.startsWith('/about/')) return '101';
  return '199';
}

export function ceefaxDateLabel(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
    .format(date)
    .replace(',', '')
    .toUpperCase();
}

export function readCeefaxPreference(): boolean {
  try {
    return window.localStorage.getItem(CEEFAX_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeCeefaxPreference(on: boolean): void {
  try {
    window.localStorage.setItem(CEEFAX_STORAGE_KEY, on ? '1' : '0');
  } catch {
    // Private mode can block storage; the class still applies for this visit.
  }
}

export function applyCeefaxClass(on: boolean, pathname: string): void {
  const active = on && !isCeefaxExcludedPath(pathname);
  document.documentElement.classList.toggle('ceefax', active);
}
