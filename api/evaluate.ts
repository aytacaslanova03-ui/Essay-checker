import type { IncomingMessage, ServerResponse } from 'node:http';
import { ApiError, evaluateEssay } from '../server/gemini.ts';

interface VercelRequest extends IncomingMessage {
  body?: Record<string, unknown>;
  method?: string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Yalnız POST sorğularına icazə verilir.' });
    return;
  }

  try {
    const result = await evaluateEssay({
      examImages: req.body?.examImages,
      essayText: req.body?.essayText,
      handwritingImage: req.body?.handwritingImage,
    });
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof ApiError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Təhlil zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.' });
  }
}
