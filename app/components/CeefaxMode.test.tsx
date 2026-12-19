/** @jest-environment jsdom */

import { fireEvent, render, screen } from '@testing-library/react';
import { CeefaxToggle } from './CeefaxMode';

let mockPathname = '/about';

jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

describe('CeefaxToggle', () => {
  beforeEach(() => {
    mockPathname = '/about';
    window.localStorage.clear();
    document.documentElement.classList.remove('ceefax');
  });

  it('turns the public site into Ceefax and remembers the choice', () => {
    render(<CeefaxToggle />);
    fireEvent.click(screen.getByRole('button', { name: 'Turn on EN/P100 view' }));

    expect(document.documentElement.classList.contains('ceefax')).toBe(true);
    expect(window.localStorage.getItem('eas-ceefax')).toBe('1');
    expect(screen.getByRole('button', { name: 'Turn off EN/P100 view' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Turn off EN/P100 view' })).toHaveTextContent('EN/P100');
  });

  it('stays hidden on private league pages', () => {
    mockPathname = '/p/bb26';
    window.localStorage.setItem('eas-ceefax', '1');
    render(<CeefaxToggle />);

    expect(screen.queryByRole('button', { name: /EN\/P100 view/ })).toBeNull();
    expect(document.documentElement.classList.contains('ceefax')).toBe(false);
  });
});
