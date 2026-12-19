import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { watchForUpdates } from './update';
import './styles.css';
createRoot(document.getElementById('root')!).render(<App />);
watchForUpdates();
