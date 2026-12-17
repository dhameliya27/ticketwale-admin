import '@fontsource-variable/google-sans-flex';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { appConfig } from './config/app';

const root = document.getElementById('root');
if (!root) {
  throw new Error('The admin application is missing its root element.');
}

document.title = appConfig.name;
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
