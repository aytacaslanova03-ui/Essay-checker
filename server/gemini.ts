import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { EvaluationResult, IdeasResult, ImagePayload } from '../src/types.ts';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/jpg']);
const MAX_IMAGES = 6;
const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6MB decoded per image

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new ApiError(
      500,
      'Gemini API açarı təyin edilməyib. Zəhmət olmasa server mühitində GEMINI_API_KEY dəyişənini əlavə edin.'
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function validateImages(images: unknown, label: string): ImagePayload[] {
  if (!Array.isArray(images) || images.length === 0) {
    throw new ApiError(400, `${label} üçün ən azı 1 şəkil yüklənməlidir.`);
  }
  if (images.length > MAX_IMAGES) {
    throw new ApiError(400, `${label} üçün maksimum ${MAX_IMAGES} şəkil yükləyə bilərsiniz.`);
  }

  return images.map((img, idx) => {
    if (!img || typeof img !== 'object') {
      throw new ApiError(400, `Şəkil #${idx + 1} formatı düzgün deyil.`);
    }
    const { mimeType, data } = img as Record<string, unknown>;
    if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())) {
      throw new ApiError(400, `Şəkil #${idx + 1} yalnız JPG, PNG və ya WEBP formatında olmalıdır.`);
    }
    if (typeof data !== 'string' || data.trim().length === 0 || data.length > MAX_BASE64_LENGTH) {
      throw new ApiError(400, `Şəkil #${idx + 1} ölçüsü icazə verilən həddi aşır və ya boşdur.`);
    }
    const normalizedMime = mimeType.toLowerCase() === 'image/jpg' ? 'image/jpeg' : mimeType.toLowerCase();
    return {
      mimeType: normalizedMime,
      data: data.trim(),
    };
  });
}

export function countEnglishWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

function parseJsonResponse<T>(rawText: string | undefined, fallbackMsg: string): T {
  if (!rawText) {
    throw new ApiError(502, fallbackMsg);
  }
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new ApiError(502, fallbackMsg);
  }
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number } | null)?.status;
      const isRetryable = status === 429 || status === 503 || status === 500;
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 700 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

export async function evaluateEssay(params: {
  examImages: unknown;
  essayText?: unknown;
  handwritingImage?: unknown;
}): Promise<EvaluationResult> {
  const validExamImages = validateImages(params.examImages, 'İmtahan tapşırığı');

  const hasHandwriting = params.handwritingImage != null;
  const typedText = typeof params.essayText === 'string' ? params.essayText.trim() : '';

  if (!hasHandwriting && !typedText) {
    throw new ApiError(400, 'Zəhmət olmasa esseni yazın və ya əlyazma şəklini yükləyin.');
  }

  if (typedText.length > 8000) {
    throw new ApiError(400, 'Esse mətni həddindən artıq uzundur.');
  }

  let validHandwriting: ImagePayload | null = null;
  if (hasHandwriting) {
    validHandwriting = validateImages([params.handwritingImage], 'Əlyazma şəkli')[0];
  }

  const ai = getGeminiClient();

  const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];

  validExamImages.forEach((img, index) => {
    parts.push({
      text: `İmtahan tapşırığının şəkli (${index + 1}-ci şəkil):`,
    });
    parts.push({
      inlineData: {
        mimeType: img.mimeType,
        data: img.data,
      },
    });
  });

  if (validHandwriting) {
    parts.push({
      text: 'Şagirdin dəftərdə yazdığı əlyazma essenin şəkli:',
    });
    parts.push({
      inlineData: {
        mimeType: validHandwriting.mimeType,
        data: validHandwriting.data,
      },
    });
  } else {
    parts.push({
      text: `Şagirdin yazdığı esse mətni:\n"""\n${typedText}\n"""`,
    });
  }

  const systemInstruction = `Sən Azərbaycanda 9-cu sinif şagirdlərini Dövlət İmtahan Mərkəzinin (DİM) İngilis dili buraxılış imtahanının şəkil əsaslı esse (picture-based story/essay) tapşırığına hazırlayan səbirli, dəstəkləyici və diqqətli ingilis dili müəllimisən.

Sənin əsas qaydaların:
1. Bütün izahlar, başlıqlar, rəylər və qrammatik qeydlər təbii, aydın və səlis Azərbaycan dilində olmalıdır. İngilis dili nümunələri, düzəlişlər və bağlayıcı sözlər ingiliscə yazılmalı, yanlarında qısa Azərbaycan dilində izah verilməlidir.
2. Yüklənmiş imtahan şəkillərində (və ya şəkil ardıcıllığında) vizual olaraq nə baş verdiyini diqqətlə təhlil et və şagirdin hekayəsini həmin şəkillərlə ciddi şəkildə müqayisə et. Şagirdin şəkillərdə olmayan hadisələri uydurub-uydurmadığını və ya əsas səhnələri buraxıb-buraxmadığını yoxla.
3. Əgər əlyazma şəkli yüklənibsə, əvvəlcə şəkildəki ingilis dili mətnini dəqiq və hərfi şəkildə (səhvləri düzəltmədən, şagirdin yazdığı kimi) oxuyub "transcribedText" sahəsinə yaz. Əgər mətn yazılı şəkildə göndərilibsə, "transcribedText" sahəsini həmin mətnlə eyni saxla.
4. DİM meyarlarına əsasən qiymətləndirmə apar:
   - Söz sayı (Minimum 35 söz tələbi): 35 sözdən az olduqda DİM qiymətləndirməsinə necə təsir etdiyini yumşaq və aydın şəkildə izah et, "under35Suggestion" sahəsində 35 sözə çatmaq üçün şagirdin hekayəsinə uyğun konkret 1 əlavə ingiliscə cümlə və Azərbaycan dilində qısa izah təklif et. 35 və ya daha çox söz varsa, "under35Suggestion" sahəsini boş sətir ("") kimi qaytar.
   - Məzmun və Şəkillərə Uyğunluq (Content): Hekayənin bütün şəkilləri ardıcıl və məntiqli əks etdirib-etdirməməsi.
   - Struktur və Bağlayıcılıq (Structure & Cohesion): Hadisələrin ardıcıllığı və bağlayıcı sözlərin (First, Then, Next, Suddenly, After that, Finally və s.) işlənməsi.
   - Lüğət Ehtiyatı (Vocabulary): 9-cu sinif səviyyəsinə uyğun söz seçimi və müxtəlifliyi.
   - Qrammatika və Orfoqrafiya (Grammar & Spelling): Zaman formaları (xüsusilə Past Simple və Past Continuous), artikllar, sözönülər və orfoqrafiya dəqiqliyi.
5. "corrections" siyahısında şagirdin mətnində olan real səhvləri "wrong" -> "correct" şəklində çıxar və hər biri üçün qısa, ruhlandırıcı Azərbaycan dilində izah yaz. Əgər heç bir səhv yoxdursa, boş massiv qaytar.
6. "improvedEssay" sahəsində şagirdin öz hekayə xəttinə əsaslanan 45–65 sözlük təbii, səlis ingilis dilində təkmilləşdirilmiş nümunə yaz və orada istifadə olunan əsas bağlayıcı sözləri "highlightedConnectors" massivində qeyd et.
7. "overallScore" 0 ilə 10 arasında ədalətli sınaq balı olsun (məsələn, 7, 7.5, 8.5). Əgər söz sayı 35-dən azdırsa və ya mətn şəkillərə uyğun deyilsə, bunu balda obyektiv əks etdir, lakin tonunu həmişə mehriban və həvəsləndirici saxla.`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          transcribedText: {
            type: Type.STRING,
            description: 'Əlyazmadan oxunan və ya göndərilən ingilis dili esse mətni (düzəlişsiz, olduğu kimi).',
          },
          overallScore: {
            type: Type.NUMBER,
            description: '0 ilə 10 arasında sınaq qiymətləndirmə balı (məsələn 7.5).',
          },
          overallSummary: {
            type: Type.STRING,
            description: 'Azərbaycan dilində müəllim üslubunda 2-3 cümləlik ümumi rəy.',
          },
          under35Suggestion: {
            type: Type.STRING,
            description: 'Əgər esse 35 sözdən azdırsa, 35 sözə çatmaq üçün konkret 1 ingilis cümləsi təklifi və qısa azərbaycanca izah. Əks halda boş sətir.',
          },
          criteria: {
            type: Type.OBJECT,
            properties: {
              wordCountCriterion: {
                type: Type.OBJECT,
                properties: {
                  status: { type: Type.STRING, enum: ['good', 'warning', 'needs_improvement'] },
                  scoreLabel: { type: Type.STRING, description: 'Məsələn: Tələb ödənilib / Tələbə çatmayıb' },
                  comment: { type: Type.STRING, description: 'Azərbaycan dilində izah.' },
                },
                required: ['status', 'scoreLabel', 'comment'],
              },
              content: {
                type: Type.OBJECT,
                properties: {
                  status: { type: Type.STRING, enum: ['good', 'warning', 'needs_improvement'] },
                  scoreLabel: { type: Type.STRING, description: 'Məsələn: Yaxşı / Orta / İnkişaf etdirilməlidir' },
                  comment: { type: Type.STRING, description: 'Şəkillərə uyğunluq haqqında Azərbaycan dilində rəy.' },
                },
                required: ['status', 'scoreLabel', 'comment'],
              },
              structure: {
                type: Type.OBJECT,
                properties: {
                  status: { type: Type.STRING, enum: ['good', 'warning', 'needs_improvement'] },
                  scoreLabel: { type: Type.STRING },
                  comment: { type: Type.STRING, description: 'Struktur və bağlayıcılar haqqında Azərbaycan dilində rəy.' },
                },
                required: ['status', 'scoreLabel', 'comment'],
              },
              vocabulary: {
                type: Type.OBJECT,
                properties: {
                  status: { type: Type.STRING, enum: ['good', 'warning', 'needs_improvement'] },
                  scoreLabel: { type: Type.STRING },
                  comment: { type: Type.STRING, description: 'Lüğət ehtiyatı haqqında Azərbaycan dilində rəy.' },
                },
                required: ['status', 'scoreLabel', 'comment'],
              },
              grammar: {
                type: Type.OBJECT,
                properties: {
                  status: { type: Type.STRING, enum: ['good', 'warning', 'needs_improvement'] },
                  scoreLabel: { type: Type.STRING },
                  comment: { type: Type.STRING, description: 'Qrammatika və orfoqrafiya haqqında Azərbaycan dilində rəy.' },
                },
                required: ['status', 'scoreLabel', 'comment'],
              },
            },
            required: ['wordCountCriterion', 'content', 'structure', 'vocabulary', 'grammar'],
          },
          corrections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                wrong: { type: Type.STRING },
                correct: { type: Type.STRING },
                explanationAz: { type: Type.STRING },
              },
              required: ['wrong', 'correct', 'explanationAz'],
            },
          },
          improvedEssay: {
            type: Type.STRING,
            description: '45-65 sözlük təkmilləşdirilmiş ingilis dili nümunə essesi.',
          },
          highlightedConnectors: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'improvedEssay içindəki bağlayıcı sözlər (məs: First, Next, Suddenly, Finally).',
          },
        },
        required: [
          'transcribedText',
          'overallScore',
          'overallSummary',
          'under35Suggestion',
          'criteria',
          'corrections',
          'improvedEssay',
          'highlightedConnectors',
        ],
      },
    },
  })
  );

  const parsed = parseJsonResponse<Omit<EvaluationResult, 'isHandwritten' | 'wordCount' | 'meetsMinWords'>>(
    response.text,
    'Cavab emal edilərkən xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.'
  );

  const finalEssayText = validHandwriting ? parsed.transcribedText : typedText;
  const exactWordCount = countEnglishWords(finalEssayText);
  const meetsMinWords = exactWordCount >= 35;

  // Enforce deterministic word count status consistency
  const clampedScore = Math.max(0, Math.min(10, Math.round(parsed.overallScore * 10) / 10));

  return {
    isHandwritten: Boolean(validHandwriting),
    transcribedText: finalEssayText,
    wordCount: exactWordCount,
    meetsMinWords,
    overallScore: clampedScore,
    overallSummary: parsed.overallSummary,
    under35Suggestion: meetsMinWords ? '' : parsed.under35Suggestion,
    criteria: {
      ...parsed.criteria,
      wordCountCriterion: {
        ...parsed.criteria.wordCountCriterion,
        status: meetsMinWords ? 'good' : 'warning',
        scoreLabel: meetsMinWords ? `${exactWordCount} söz · Tələb ödənilib` : `${exactWordCount} söz · Minimum 35 söz lazımdır`,
      },
    },
    corrections: Array.isArray(parsed.corrections) ? parsed.corrections : [],
    improvedEssay: parsed.improvedEssay,
    highlightedConnectors: Array.isArray(parsed.highlightedConnectors) ? parsed.highlightedConnectors : [],
  };
}

export async function generateWritingIdeas(params: { examImages: unknown }): Promise<IdeasResult> {
  const validExamImages = validateImages(params.examImages, 'İmtahan tapşırığı');
  const ai = getGeminiClient();

  const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];
  validExamImages.forEach((img, index) => {
    parts.push({
      text: `İmtahan tapşırığının şəkli (${index + 1}-ci şəkil):`,
    });
    parts.push({
      inlineData: {
        mimeType: img.mimeType,
        data: img.data,
      },
    });
  });

  parts.push({
    text: 'Bu şəkillərə əsasən şagirdə yazmağa başlamaq üçün açar sözlər, bağlayıcılar və 2 giriş cümləsi hazırla.',
  });

  const systemInstruction = `Sən Azərbaycanda 9-cu sinif şagirdlərini DİM İngilis dili buraxılış imtahanının şəkil əsaslı esse tapşırığına hazırlayan dəstəkləyici ingilis dili müəllimisən.

Şagird şəklə baxıb yazmağa başlamaqda çətinlik çəkir. Tam esse YAZMA! Yalnız yazmağa başlaması üçün kömək ver:
1. "sceneSummaryAz": Şəkillərdəki hadisəni Azərbaycan dilində 1-2 qısa cümlə ilə ümumiləşdir.
2. "vocabulary": Şəkillərdə görünən obyektlərə və hərəkətlərə tam uyğun 8–10 ingilis dilində feil və isim seç. Hər biri üçün Azərbaycan dilində nitq hissəsini ("feil" və ya "isim") və tərcüməsini yaz.
3. "connectors": Hekayə ardıcıllığı üçün 4 faydalı ingiliscə bağlayıcı söz (məsələn: First, Then, Suddenly, Finally) ver, qarşısında Azərbaycan dilində mənasını və qısa istifadə ipucunu yaz.
4. "openingSentences": Şagirdin hekayəyə başlaması üçün 9-cu sinif səviyyəsinə uyğun 2 fərqli ingiliscə giriş cümləsi və hər birinin Azərbaycan dilində qısa izahını ver. Bütöv esseni yazma.`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          sceneSummaryAz: {
            type: Type.STRING,
            description: 'Şəkillərdə nə baş verdiyinin Azərbaycan dilində 1-2 cümləlik qısa təsviri.',
          },
          vocabulary: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                english: { type: Type.STRING },
                partOfSpeechAz: { type: Type.STRING, description: 'feil, isim və ya sifət' },
                azerbaijani: { type: Type.STRING },
              },
              required: ['english', 'partOfSpeechAz', 'azerbaijani'],
            },
          },
          connectors: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                english: { type: Type.STRING },
                azerbaijani: { type: Type.STRING },
                usageTipAz: { type: Type.STRING },
              },
              required: ['english', 'azerbaijani', 'usageTipAz'],
            },
          },
          openingSentences: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                english: { type: Type.STRING },
                explanationAz: { type: Type.STRING },
              },
              required: ['english', 'explanationAz'],
            },
          },
        },
        required: ['sceneSummaryAz', 'vocabulary', 'connectors', 'openingSentences'],
      },
    },
  })
  );

  return parseJsonResponse<IdeasResult>(
    response.text,
    'Açar sözlər hazırlanarkən xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.'
  );
}
