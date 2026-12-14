import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  handleAiChat,
  handleForecastInsight,
  handleHealth,
  handleMarketRates,
  handleParseTransaction,
  handleScanReceipt,
  handleTranscribeAndParse,
} from './api/_lib/aiHandlers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.all('/api/health', (req, res) => void handleHealth(req, res));
  app.all('/api/market-rates', (req, res) => void handleMarketRates(req, res));
  app.all('/api/ai/parse-transaction', (req, res) => void handleParseTransaction(req, res));
  app.all('/api/ai/transcribe-and-parse', (req, res) => void handleTranscribeAndParse(req, res));
  app.all('/api/ai/scan-receipt', (req, res) => void handleScanReceipt(req, res));
  app.all('/api/ai/forecast-insight', (req, res) => void handleForecastInsight(req, res));
  app.all('/api/ai/chat', (req, res) => void handleAiChat(req, res));

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Saku server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Saku server:', err);
  process.exit(1);
});
