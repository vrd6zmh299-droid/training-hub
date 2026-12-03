import { useEffect, useState } from 'react';
import { parseHash, type Location } from './routes';

export function useRoute(): Location {
  const [loc, setLoc] = useState<Location>(() => parseHash(location.hash));
  useEffect(() => {
    const onChange = () => {
      setLoc(parseHash(location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return loc;
}
