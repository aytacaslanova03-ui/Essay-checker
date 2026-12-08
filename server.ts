import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApiError, evaluateEssay, generateWritingIdeas } from './server/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function handleError(res: Response, error: unknown): void {
  if (error instanceof ApiError) {
    res.status(error.status).json({ error: error.message });
    return;
  }

  const errObj = error as { status?: number; message?: string } | null;
  const status = typeof errObj?.status === 'number' ? errObj.status : 500;
  const rawMessage = errObj?.message || '';

  if (status === 400 || rawMessage.includes('API_KEY_INVALID')) {
    res.status(400).json({
      error: 'API açarı düzgün deyil və ya sorğu formatı qəbul edilmədi. Zəhmət olmasa yenidən yoxlayın.',
    });
    return;
  }
  if (status === 403 || rawMessage.includes('PERMISSION_DENIED')) {
    res.status(403).json({
      error: 'Gemini API icazəsi təsdiqlənmədi. Zəhmət olmasa Settings > Secrets bölməsindən API açarını yoxlayın.',
    });
    return;
  }
  if (status === 404 || rawMessage.includes('NOT_FOUND')) {
    res.status(404).json({
      error: 'Seçilmiş AI modeli hazırda əlçatan deyil. Zəhmət olmasa səhifəni yeniləyib yenidən cəhd edin.',
    });
    return;
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error: 'Sorğu limiti müvəqqəti olaraq dolub. Zəhmət olmasa bir neçə saniyə sonra yenidən cəhd edin.',
    });
    return;
  }
  if (status === 503 || rawMessage.includes('UNAVAILABLE')) {
    res.status(503).json({
      error: 'AI xidməti hazırda yüklüdür. Zəhmət olmasa bir neçə saniyə sonra yenidən cəhd edin.',
    });
    return;
  }

  console.error('Server error:', error);
  res.status(500).json({
    error: 'Təhlil zamanı gözlənilməz xəta baş verdi. Zəhmət olmasa bir daha cəhd edin.',
  });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/evaluate', async (req: Request, res: Response) => {
    try {
      const result = await evaluateEssay({
        examImages: req.body?.examImages,
        essayText: req.body?.essayText,
        handwritingImage: req.body?.handwritingImage,
      });
      res.json(result);
    } catch (error) {
      handleError(res, error);
    }
  });

  app.post('/api/ideas', async (req: Request, res: Response) => {
    try {
      const result = await generateWritingIdeas({
        examImages: req.body?.examImages,
      });
      res.json(result);
    } catch (error) {
      handleError(res, error);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
