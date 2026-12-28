import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  handleHealth,
  handleOsceChat,
  handleQBankGenerate,
  handleTutorChat,
} from './server/aiHandlers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const result = handleHealth();
    res.status(result.status).json(result.body);
  });

  app.post('/api/osce/chat', async (req, res) => {
    const result = await handleOsceChat(req.body);
    res.status(result.status).json(result.body);
  });

  app.post('/api/qbank/generate', async (req, res) => {
    const result = await handleQBankGenerate(req.body);
    res.status(result.status).json(result.body);
  });

  app.post('/api/tutor/chat', async (req, res) => {
    const result = await handleTutorChat(req.body);
    res.status(result.status).json(result.body);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, '..', 'dist');
    const resolvedDist = fs.existsSync(path.join(distDir, 'index.html'))
      ? distDir
      : path.resolve(__dirname);
    app.use(express.static(resolvedDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(resolvedDist, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AMC MasterFLO server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
