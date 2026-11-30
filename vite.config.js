import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

// Custom plugin to serve ./data/*.json directly at /data/* in dev and copy on build
function serveKharkivDataPlugin() {
  const dataDir = path.resolve(process.cwd(), 'data');
  return {
    name: 'serve-kharkiv-data',
    configureServer(server) {
      server.middlewares.use('/data', (req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0].replace(/^\/+/, '');
        const filePath = path.join(dataDir, cleanUrl);
        if (cleanUrl && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          fs.createReadStream(filePath).pipe(res);
          return;
        }
        next();
      });
    },
    closeBundle() {
      const outDataDir = path.resolve(process.cwd(), 'dist', 'data');
      if (fs.existsSync(dataDir)) {
        fs.mkdirSync(outDataDir, { recursive: true });
        for (const f of fs.readdirSync(dataDir)) {
          if (f.endsWith('.json')) {
            fs.copyFileSync(path.join(dataDir, f), path.join(outDataDir, f));
          }
        }
      }
    }
  };
}

export default defineConfig({
  // На GitHub Pages сайт живёт в подпапке /auto-orientir/, локально — в корне
  base: process.env.GITHUB_ACTIONS ? '/auto-orientir/' : '/',
  plugins: [react(), serveKharkivDataPlugin()],
  server: {
    port: 8000,
    host: true,
    watch: {
      usePolling: true,
      interval: 300
    }
  }
});
