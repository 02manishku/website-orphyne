import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';

// No <StrictMode>: its dev-only double mount would spin up every WebGL scene
// twice. Each page still tears down fully on unmount (see the disposers).
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
