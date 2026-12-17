import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import { websiteApiPath, backendOriginKey, parseBackendOrigin } from './src/config/api.ts';

function apiConfigurationNotice(message: string): Plugin {
  const install = ({ middlewares }: { middlewares: ViteDevServer['middlewares'] }) => {
    middlewares.use(websiteApiPath, (_req, res) => {
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ message }));
    });
  };

  return { name: 'ticketwale-api-configuration', configureServer: install, configurePreviewServer: install };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', backendOriginKey);
  const { origin, error } = parseBackendOrigin(env[backendOriginKey]);

  return {
    plugins: [react(), ...(error ? [apiConfigurationNotice(error)] : [])],
    server: {
      port: 5173,
      strictPort: true,
      proxy: origin ? { ['^' + websiteApiPath + '(?:[/?]|$)']: { target: origin, changeOrigin: true, secure: true } } : undefined,
    },
  };
});
