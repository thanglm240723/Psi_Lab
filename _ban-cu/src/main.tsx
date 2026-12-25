import { createRoot } from 'react-dom/client';
import './styles.css';
import { App } from './App';
import { startRouting } from './core/store';

startRouting();
createRoot(document.getElementById('root')!).render(<App />);
