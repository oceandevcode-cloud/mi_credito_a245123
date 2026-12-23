'use client';

import { useEffect, useState } from 'react';

/**
 * Tracks a CSS media query in the browser. The first render returns `false`
 * so server-rendered markup stays stable, then the effect syncs the real value.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);

    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);

  return matches;
}
