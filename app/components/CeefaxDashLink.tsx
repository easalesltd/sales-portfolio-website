'use client';

import { useEffect, useState } from 'react';
import { CEEFAX_EVENT, OPEN_SALES_AGENT_DASH_EVENT } from '../lib/ceefax';

export default function CeefaxDashLink({
  className,
  onOpen,
}: {
  className?: string;
  onOpen?: () => void;
}) {
  const [ceefax, setCeefax] = useState(false);

  useEffect(() => {
    const sync = () => setCeefax(document.documentElement.classList.contains('ceefax'));
    sync();
    window.addEventListener(CEEFAX_EVENT, sync);
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      window.removeEventListener(CEEFAX_EVENT, sync);
      observer.disconnect();
    };
  }, []);

  if (!ceefax) return null;

  return (
    <button
      type="button"
      className={`ceefax-dash-link ${className ?? ''}`}
      onClick={() => {
        onOpen?.();
        window.dispatchEvent(new Event(OPEN_SALES_AGENT_DASH_EVENT));
      }}
    >
      Sales Agent Dash
    </button>
  );
}
