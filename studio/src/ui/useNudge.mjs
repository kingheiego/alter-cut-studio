// One short shake when something new needs the owner's attention (a badge count goes up,
// a new AI change, an update, a new version comparison). Never loops; no motion when the
// system asks for reduced motion. Returns a class name to put on the icon / badge.
import { useEffect, useRef, useState } from 'react';

export function useNudge(value) {
  const prev = useRef(value);
  const [cls, setCls] = useState('');
  useEffect(() => {
    const before = prev.current;
    prev.current = value;
    const grew = typeof value === 'number' ? value > (Number(before) || 0) : Boolean(value) && value !== before;
    if (!grew) return undefined;
    setCls('');
    const raf = requestAnimationFrame(() => setCls('ac-nudge'));
    const t = setTimeout(() => setCls(''), 700);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, [value]);
  return cls;
}
