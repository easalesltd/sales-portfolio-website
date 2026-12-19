/** @jest-environment jsdom */

import { fireEvent, render, screen } from '@testing-library/react';
import MobileMenu from './MobileMenu';
import { companies } from '../data/companies';

jest.mock('./RequestVisitForm', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

describe('MobileMenu partner brands', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('ceefax');
  });

  it('scrolls the open drawer instead of clipping the brand list', () => {
    render(<MobileMenu />);

    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show partner brand list' }));

    const drawer = screen.getByRole('dialog', { name: 'Menu' });
    expect(drawer.className).not.toMatch(/translate-x/);

    const scroller = document.getElementById('mobile-menu-scroll');
    expect(scroller).toBeTruthy();
    expect(scroller?.className).toContain('overflow-y-auto');
    expect(scroller?.className).toContain('h-full');

    const brands = document.getElementById('mobile-menu-brands-subnav');
    expect(brands?.className).toContain('grid-rows-[1fr]');
    expect(brands?.className).not.toContain('max-h-');
    expect(brands?.className).not.toContain('overflow-hidden');

    for (const company of companies) {
      expect(screen.getByRole('link', { name: company.name })).toBeInTheDocument();
    }
  });

  it('keeps the EN/P100 toggle inside the opened menu', () => {
    render(<MobileMenu />);
    expect(screen.queryByRole('button', { name: 'Turn on EN/P100 view' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    const toggle = screen.getByRole('button', { name: 'Turn on EN/P100 view' });
    const contact = screen.getByRole('link', { name: 'Contact' });
    expect(toggle).toBeInTheDocument();
    expect(contact.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows Sales Agent Dash in the Ceefax mobile menu', () => {
    window.localStorage.setItem('eas-ceefax', '1');
    document.documentElement.classList.add('ceefax');
    render(<MobileMenu />);
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(screen.getByRole('button', { name: 'Sales Agent Dash' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Turn off EN/P100 view' })).toBeInTheDocument();
  });
});
