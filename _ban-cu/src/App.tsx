import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { byId } from './core/registry';
import { useStore } from './core/store';
import { Home } from './home/Home';
import { Lab } from './ui/Lab';
export function App() {
  const route = useStore((s) => s.route), lang = useStore((s) => s.lang), e = byId(route);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return <MotionConfig reducedMotion="user">{e ? <Lab exp={e} /> : <Home />}</MotionConfig>;
}
