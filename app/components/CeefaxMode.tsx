'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  CEEFAX_EVENT,
  applyCeefaxClass,
  ceefaxDateLabel,
  isCeefaxExcludedPath,
  readCeefaxPreference,
  writeCeefaxPreference,
} from '../lib/ceefax';

function useCeefaxState() {
  const pathname = usePathname() || '/';
  const [on, setOn] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      const preferred = readCeefaxPreference();
      setOn(preferred);
      applyCeefaxClass(preferred, pathname);
      setReady(true);
    };
    sync();
    window.addEventListener(CEEFAX_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CEEFAX_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [pathname]);

  return { pathname, on, ready, excluded: isCeefaxExcludedPath(pathname) };
}

export function CeefaxToggle() {
  const { pathname, on, excluded } = useCeefaxState();

  if (excluded) return null;

  return (
    <button
      type="button"
      className="ceefax-toggle"
      aria-pressed={on}
      aria-label={on ? 'Turn off EN/P100 view' : 'Turn on EN/P100 view'}
      onClick={() => {
        const next = !on;
        writeCeefaxPreference(next);
        applyCeefaxClass(next, pathname);
        window.dispatchEvent(new Event(CEEFAX_EVENT));
      }}
    >
      EN/P100
    </button>
  );
}

export function CeefaxChrome() {
  const { on, ready, excluded } = useCeefaxState();
  const [dateLabel, setDateLabel] = useState('');

  useEffect(() => {
    setDateLabel(ceefaxDateLabel(new Date()));
  }, []);

  if (!ready || !on || excluded) return null;

  return (
    <>
      <div className="ceefax-bar" aria-hidden="true">
        <span className="ceefax-bar-blocks">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span>P100</span>
        <span className="ceefax-bar-title">CEEFAX</span>
        <span className="ceefax-bar-name">EAST ANGLIAN SALES</span>
        <span className="ceefax-bar-date">{dateLabel}</span>
      </div>
      <svg className="ceefax-filters" aria-hidden="true" focusable="false">
        <filter id="ceefax-levels" colorInterpolationFilters="sRGB">
          <feComponentTransfer>
            <feFuncR type="discrete" tableValues="0 0.33 0.66 1" />
            <feFuncG type="discrete" tableValues="0 0.33 0.66 1" />
            <feFuncB type="discrete" tableValues="0 0.33 0.66 1" />
          </feComponentTransfer>
        </filter>
      </svg>
    </>
  );
}
