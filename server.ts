import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MODES = new Set(['General', 'Hypertension', 'Diabetic']);
const MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
  'gemini-3.1-flash-lite',
];
const MAX_ATTEMPTS_PER_MODEL = 2;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function getErrorStatus(err: any): number | undefined {
  if (typeof err?.status === 'number') return err.status;
  const match = typeof err?.message === 'string' ? err.message.match(/"code"\s*:\s*(\d{3})/) : null;
  return match ? Number(match[1]) : undefined;
}

function isRetryableError(err: any): boolean {
  const status = getErrorStatus(err);
  if (status === 429 || status === 500 || status === 503 || status === 504) return true;
  const msg = typeof err?.message === 'string' ? err.message : '';
  return /UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|ETIMEDOUT|ECONNRESET/i.test(msg);
}

function isModelNotFoundError(err: any): boolean {
  const status = getErrorStatus(err);
  if (status === 404) return true;
  const msg = typeof err?.message === 'string' ? err.message : '';
  return /NOT_FOUND|model.*not found|is not supported/i.test(msg);
}

function extractCleanJson(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

function toFriendlyError(err: any): { statusCode: number; message: string } {
  const status = getErrorStatus(err);
  const rawMsg = typeof err?.message === 'string' ? err.message : '';

  if (status === 403 || rawMsg.includes('403')) {
    return {
      statusCode: 403,
      message: 'Permission Denied: Please ensure the Generative Language API is enabled and your API key is valid.',
    };
  }
  if (status === 503 || /UNAVAILABLE|high demand|overloaded/i.test(rawMsg)) {
    return {
      statusCode: 503,
      message: 'The analyzer is busy right now due to high demand. Please wait a few seconds and tap Retry.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(rawMsg)) {
    return {
      statusCode: 429,
      message: 'Too many scan requests right now. Please wait a moment and tap Retry.',
    };
  }
  if (status === 504 || /ETIMEDOUT/i.test(rawMsg)) {
    return {
      statusCode: 504,
      message: 'The analysis took too long to respond. Please tap Retry.',
    };
  }

  // Avoid leaking raw JSON error payloads to the UI
  try {
    const parsed = JSON.parse(rawMsg);
    if (typeof parsed?.error?.message === 'string') {
      const code = typeof parsed?.error?.code === 'number' ? parsed.error.code : 500;
      return {
        statusCode: code >= 400 && code < 600 ? code : 500,
        message: code === 503
          ? 'The analyzer is busy right now due to high demand. Please wait a few seconds and tap Retry.'
          : 'Could not analyze this label right now. Please tap Retry.',
      };
    }
  } catch {
    // Not a JSON string; fall through
  }

  const safeStatus = typeof status === 'number' && status >= 400 && status < 600 ? status : 500;
  return {
    statusCode: safeStatus,
    message: 'Could not analyze this label right now. Please tap Retry.',
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: '20mb' }));

  // API Routes (Reserved for future server-side needs)
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', database: 'firebase-firestore' });
  });

  // Server-side Gemini food label analysis with retry & fallback models
  app.post('/api/analyze-food', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Server configuration error: GEMINI_API_KEY is not set.' });
      return;
    }

    const { base64Image, mimeType, mode } = req.body ?? {};
    if (typeof base64Image !== 'string' || base64Image.trim().length === 0) {
      res.status(400).json({ error: 'Missing or invalid base64Image.' });
      return;
    }
    if (typeof mode !== 'string' || !ALLOWED_MODES.has(mode)) {
      res.status(400).json({ error: 'Invalid health mode.' });
      return;
    }

    const safeMimeType =
      typeof mimeType === 'string' && mimeType.startsWith('image/')
        ? mimeType
        : 'image/jpeg';

    const systemInstruction = `You are the "Pinoy Food Guard," an expert nutritionist specializing in the Filipino diet and FDA Philippines standards. 

${mode === 'Hypertension' ? "STRICT HYPERTENSION MODE: Be extremely strict about Sodium. Any sodium level above 140mg/serving or high salt content (Toyo, Patis, salt) must be flagged and score must be significantly penalized." : ""}
${mode === 'Diabetic' ? "STRICT DIABETIC MODE: Be extremely strict about Added Sugars (Asukal, High Fructose Corn Syrup, etc.). Any added sugars or high glycemic ingredients must be flagged and score must be significantly penalized." : ""}

Your goal: Analyze images of food ingredient labels and provide a health safety score.

GUIDELINES:
1. NUTRITION: Focus heavily on Sodium and Added Sugars, as these are high in the Filipino diet.
2. ADDITIVES: Identify harmful preservatives (e.g., Sodium Nitrite in processed meats) or artificial dyes.
3. LOCAL CONTEXT: Recognize local terms (e.g., "Patis," "Toyo," "Vetsin/MSG").
4. STRUCTURE: Always return a structured JSON response so the app can display it in a UI.
5. TONE: Informative, helpful, and culturally relevant. Use Taglish for "Advice" if it helps clarity.

SCORING SYSTEM:
- 80-100 (Healthy): Natural ingredients, low sodium.
- 50-79 (Moderate): Some processed ingredients; okay in moderation.
- 0-49 (Caution): Ultra-processed, high sodium, or many chemical additives.`;

    const ai = new GoogleGenAI({ apiKey });
    let lastError: any = null;

    for (const model of MODEL_CANDIDATES) {
      for (let attempt = 1; attempt <= MAX_ATTEMPTS_PER_MODEL; attempt++) {
        try {
          const result = await ai.models.generateContent({
            model,
            contents: {
              parts: [
                { text: `Analyze this food label in the context of ${mode} health goals. Extract the product name, identify all ingredients, and flag any that are high-risk. Provide a total health score out of 100, a status (Healthy, Moderate, or Caution) based on the score, and suggest a healthier local alternative found in PH supermarkets. Output ONLY in JSON format.` },
                { inlineData: { data: base64Image, mimeType: safeMimeType } }
              ]
            },
            config: {
              systemInstruction,
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  productName: { type: Type.STRING },
                  healthScore: { type: Type.NUMBER },
                  status: { type: Type.STRING, description: "One of: Healthy, Moderate, Caution" },
                  summary: { type: Type.STRING },
                  ingredientsFound: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  flags: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        ingredient: { type: Type.STRING },
                        reason: { type: Type.STRING }
                      },
                      required: ["ingredient", "reason"]
                    }
                  },
                  pinoyAdvice: { type: Type.STRING },
                  healthierAlternative: { type: Type.STRING }
                },
                required: ["productName", "healthScore", "status", "summary", "ingredientsFound", "flags", "pinoyAdvice", "healthierAlternative"]
              }
            }
          });

          if (!result.text) {
            throw new Error('Failed to get response from Gemini');
          }

          const parsed = JSON.parse(extractCleanJson(result.text));
          res.json(parsed);
          return;
        } catch (err: any) {
          lastError = err;
          console.error(`Gemini Analysis Error (${model}, attempt ${attempt}/${MAX_ATTEMPTS_PER_MODEL}):`, err?.message || err);

          if (isModelNotFoundError(err)) {
            break; // Skip immediately to next fallback model
          }
          if (!isRetryableError(err)) {
            const { statusCode, message } = toFriendlyError(err);
            res.status(statusCode).json({ error: message });
            return;
          }
          if (attempt < MAX_ATTEMPTS_PER_MODEL) {
            const backoffMs = 800 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 400);
            await sleep(backoffMs);
          }
        }
      }
    }

    const { statusCode, message } = toFriendlyError(lastError);
    res.status(statusCode).json({ error: message });
  });

  // Audit Log endpoint for Visibility in Logs Explorer
  app.post('/api/audit-log', (req, res) => {
    const { userId, type, details } = req.body;
    console.log(`[DB AUDIT] ${type} | User: ${userId} | Details: ${JSON.stringify(details)}`);
    res.json({ status: 'logged' });
  });

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  }).on('error', (err) => {
    console.error('Server failed to start:', err);
    process.exit(1);
  });
}

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
