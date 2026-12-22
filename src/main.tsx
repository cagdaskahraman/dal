import { createRoot } from 'react-dom/client';
import './fonts.css';
import './styles.css';
import { App } from './App';
import { listenInstall } from './state/install';

listenInstall();

const root = createRoot(document.getElementById('root')!);
if (import.meta.env.DEV && ['#galeri', '#gokyuzu'].includes(location.hash)) import('./dev-gallery').then(({ Gallery, Skies }) => root.render(location.hash === '#galeri' ? <Gallery /> : <Skies />));
else root.render(<App />);
