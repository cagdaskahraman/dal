import { createRoot } from 'react-dom/client';
import './fonts.css';
import './styles.css';
import { App } from './App';
import { listenInstall } from './state/install';

listenInstall();

const root = createRoot(document.getElementById('root')!);
if (import.meta.env.DEV && location.hash === '#galeri') import('./dev-gallery').then(({ Gallery }) => root.render(<Gallery />));
else root.render(<App />);
