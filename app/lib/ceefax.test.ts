import { readFileSync } from 'fs';
import { join } from 'path';
import { ceefaxDateLabel, ceefaxPageNumber, isCeefaxExcludedPath } from './ceefax';

describe('ceefax helpers', () => {
  it('maps public pages to teletext page numbers', () => {
    expect(ceefaxPageNumber('/')).toBe('100');
    expect(ceefaxPageNumber('/partner-brands')).toBe('200');
    expect(ceefaxPageNumber('/companies/boxer-gifts')).toBe('201');
    expect(ceefaxPageNumber('/recipes/mince-pies')).toBe('104');
  });

  it('leaves private league pages out of the skin', () => {
    expect(isCeefaxExcludedPath('/p/bb26')).toBe(true);
    expect(isCeefaxExcludedPath('/p/ep2627')).toBe(true);
    expect(isCeefaxExcludedPath('/about')).toBe(false);
  });

  it('formats the Ceefax date in uppercase', () => {
    expect(ceefaxDateLabel(new Date('2026-12-19T12:00:00Z'))).toMatch(/^[A-Z]{3} \d{1,2} [A-Z]{3}$/);
  });

  it('turns highlighted buttons yellow without leaving the header logo highlighted', () => {
    const css = readFileSync(join(__dirname, '../ceefax.css'), 'utf8');
    expect(css).toContain(":is(button, [type='submit']):not(:disabled):hover");
    expect(css).toContain(":is(button, [type='submit']):not(:disabled):is(:focus-visible, :active)");
    expect(css).toContain('a[class]:hover');
    expect(css).toContain('header a:is(:hover, :focus-visible) .ceefax-logo-word');
    expect(css).toContain('color: #ffff00 !important;');
    expect(css).not.toContain('color: inherit');
  });
});
