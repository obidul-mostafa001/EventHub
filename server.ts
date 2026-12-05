import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createApp } from './src/server/app.ts';
import { config } from './src/server/config.ts';

async function startServer() {
  const app = createApp();
  const isProd = config.isProd;

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      app.get('/', (_req, res) => {
        res.status(200).json({
          success: true,
          message: 'EventHub API running',
        });
      });
    }
  }

  app.listen(config.port, '0.0.0.0', () => {
    console.log(`EventHub full-stack server listening on http://0.0.0.0:${config.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EventHub server:', err);
  process.exit(1);
});
