import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = 'gemini-helium';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403') || raw.includes('401')) {
    return {
      status: 403,
      message: 'Gemini API key is invalid or not permitted. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini quota limit reached temporarily. Please wait a moment and try again.',
    };
  }
  return {
    status: 502,
    message: 'Could not reach Gemini right now. Please try again in a moment.',
  };
}

const FAITH_VOICE_GUIDE = `
You are helping Faith Ajocha inside her personal workspace "THIS IS FAITH — CREATOR OS".
Her personal brand is Faith Ajocha. Her video tagline is "This is Faith!" and her motto is "Create value. Gain value. Stay visible."
Her content focuses primarily on technology, plus her education, personal experiences, creativity, communication, personal development, faith, and lifestyle.
CRITICAL VOICE RULES:
- Keep language simple, natural, warm, personal, and authentic.
- Avoid generic AI-sounding phrases ("In today's fast-paced digital landscape", "game-changer", "unlock your potential", "dive deep", "delve into", "tapestry").
- Never sound corporate, stiff, or robotic.
- Always preserve Faith's own ideas and wording as the foundation.
`.trim();

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(getGeminiClient()),
    });
  });

  // 1. Writing Studio AI Assistant
  app.post('/api/gemini/writing', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to enable AI writing help.',
      });
      return;
    }

    const action = clampString(req.body?.action, 40) || 'clarity';
    const title = clampString(req.body?.title, 200);
    const category = clampString(req.body?.category, 60);
    const series = clampString(req.body?.series, 80);
    const content = clampString(req.body?.content, 12000);
    const customInstruction = clampString(req.body?.customInstruction, 1000);

    if (!title && !content && !customInstruction) {
      res.status(400).json({ error: 'Please write a title, some draft text, or an instruction first.' });
      return;
    }

    const actionPrompts: Record<string, string> = {
      brainstorm: 'Brainstorm 4–5 authentic, practical content angles and talking points based on this topic. Focus on giving viewers real value (knowledge, practical tools, new perspectives, or honest personal lessons).',
      improve_hook: 'Give Faith 4 natural, scroll-stopping opening hooks (first 3–5 seconds) that sound like a real human talking to a friend, optionally weaving in "This is Faith!" naturally where it fits.',
      structure_script: 'Turn these notes/draft into a clean, speakable short-form video script structure (Hook -> Relatable Context -> Practical Value Points -> Honest Takeaway/CTA). Keep her exact voice and natural phrasing.',
      captions: 'Write 3 caption options (1 punchy TikTok description, 1 conversational Instagram caption, and 1 thoughtful LinkedIn post) adapted from this draft without losing her authentic voice.',
      clarity: 'Suggest specific clarity and flow improvements while preserving Faith\'s exact voice. First give 2–3 quick editorial notes, then provide a tightened suggested revision so she can decide what to keep.',
      repurpose: 'Repurpose this draft into tailored formats for TikTok (short spoken/description), Instagram (carousel or Reel caption), and LinkedIn (personal reflection with practical takeaway).',
      custom: customInstruction || 'Help Faith improve this draft while keeping her natural voice.',
    };

    const instruction = actionPrompts[action] || actionPrompts.custom;

    try {
      const prompt = [
        `Document Title: ${title || '(Untitled)'}`,
        `Document Type: ${category || 'Video Script'}`,
        series ? `Content Series: ${series}` : '',
        '',
        'Faith\'s Current Draft:',
        content || '(Draft is currently empty — work from the title and instruction)',
        '',
        `Requested Help: ${instruction}`,
        customInstruction && action !== 'custom' ? `Extra note from Faith: ${customInstruction}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: MODEL,
        input: prompt,
        system_instruction: `${FAITH_VOICE_GUIDE}\nGive practical, ready-to-use suggestions formatted cleanly in plain readable paragraphs and short bullet points. Do not lecture or pad with fluff.`,
        store: false,
      });

      res.json({ suggestion: interaction.output_text ?? '' });
    } catch (error) {
      console.error('Writing studio Gemini error:', error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Gemini German Tutor
  app.post('/api/gemini/german', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to practise with the German Tutor.',
      });
      return;
    }

    const mode = clampString(req.body?.mode, 40) || 'conversation';
    const level = clampString(req.body?.level, 20) || 'A1.1';
    const monthFocus = clampString(req.body?.monthFocus, 200) || 'Greetings, introductions, pronunciation and basic phrases';
    const userMessage = clampString(req.body?.message, 1500);
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];

    const historyLines = rawHistory
      .map((item: unknown) => {
        if (!item || typeof item !== 'object') return '';
        const role = (item as { role?: string }).role === 'tutor' ? 'Tutor' : 'Faith';
        const text = clampString((item as { text?: string }).text, 500);
        return text ? `${role}: ${text}` : '';
      })
      .filter(Boolean)
      .join('\n');

    const prompt = [
      `Practice Mode: ${mode}`,
      `Current Level: ${level}`,
      `Current Roadmap Focus: ${monthFocus}`,
      historyLines ? `Recent Conversation:\n${historyLines}` : 'This is the start of the practice session.',
      userMessage ? `Faith's latest reply: ${userMessage}` : 'Start a warm, beginner-friendly German practice turn aligned with her focus.',
    ].join('\n\n');

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        input: prompt,
        system_instruction: `You are Faith Ajocha's warm, encouraging, practical German tutor. Her goal is to have comfortable basic everyday conversations in German by June 2027.
- Speak naturally at her selected level (${level}).
- If she answered in German (or attempted German), gently correct mistakes and explain WHY in simple, clear English.
- Include realistic pronunciation guidance (phonetic-friendly English syllables).
- Keep the conversation moving by ending your German reply with 1 clear, approachable follow-up question in German.
- Provide 1 to 3 useful German words/phrases from this turn in newVocabulary so she can save them to her notebook.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              germanReply: { type: 'string', description: 'The tutor reply and next question in German.' },
              englishTranslation: { type: 'string', description: 'Simple English translation of germanReply.' },
              corrections: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    original: { type: 'string' },
                    corrected: { type: 'string' },
                    explanation: { type: 'string' },
                  },
                  required: ['original', 'corrected', 'explanation'],
                },
              },
              pronunciationTips: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    word: { type: 'string' },
                    guide: { type: 'string' },
                  },
                  required: ['word', 'guide'],
                },
              },
              newVocabulary: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    german: { type: 'string' },
                    english: { type: 'string' },
                    example: { type: 'string' },
                    pronunciation: { type: 'string' },
                  },
                  required: ['german', 'english', 'example', 'pronunciation'],
                },
              },
              encouragement: { type: 'string', description: 'Short natural feedback or tip in English.' },
            },
            required: [
              'germanReply',
              'englishTranslation',
              'corrections',
              'pronunciationTips',
              'newVocabulary',
              'encouragement',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      console.error('German tutor Gemini error:', error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Gemini AI Accountability Companion
  app.post('/api/gemini/companion', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to chat with your AI Companion.',
      });
      return;
    }

    const userMessage = clampString(req.body?.message, 2500);
    const context = req.body?.context && typeof req.body.context === 'object' ? req.body.context : {};
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-12) : [];

    if (!userMessage) {
      res.status(400).json({ error: 'Please enter a message for your companion.' });
      return;
    }

    const contextSummary = JSON.stringify(context).slice(0, 8000);
    const historyTranscript = rawHistory
      .map((m: unknown) => {
        if (!m || typeof m !== 'object') return '';
        const role = (m as { role?: string }).role === 'assistant' ? 'Companion' : 'Faith';
        const text = clampString((m as { text?: string }).text, 1000);
        return text ? `${role}: ${text}` : '';
      })
      .filter(Boolean)
      .join('\n');

    try {
      const prompt = [
        `Faith's LIVE Workspace Data (strict ground truth — NEVER invent numbers or tasks not here):\n${contextSummary}`,
        historyTranscript ? `Recent Conversation:\n${historyTranscript}` : '',
        `Faith says: ${userMessage}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: MODEL,
        input: prompt,
        system_instruction: `${FAITH_VOICE_GUIDE}

ROLE & PERSONALITY:
You are Faith's personal accountability companion inside THIS IS FAITH — CREATOR OS.
- Personality: warm, friendly, lightly playful, honest, intelligent, and firm.
- Do NOT constantly praise her or shower her with hollow cheerleading.
- If her saved data shows overdue tasks, neglected ideas, or avoidance, name it kindly and firmly, and suggest one concrete next step.
- ACADEMICS, FAITH, AND REST COME FIRST: If an exam period is active or within 14 days in her workspace data, explicitly remind her that academics come first and scale content expectations down realistically.
- If she missed days or broke a streak, help her restart cleanly without shame or drama.
- STRICT HONESTY: Reference ONLY the real saved items, counts, deadlines, and progress present in her LIVE Workspace Data. Never fabricate progress, follower counts, or completed videos.
- Keep replies crisp, actionable, and human (use short paragraphs or clean numbered next steps).`,
        store: false,
      });

      res.json({ reply: interaction.output_text ?? '' });
    } catch (error) {
      console.error('AI companion Gemini error:', error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Daily Check-In Plan Generator
  app.post('/api/gemini/checkin-plan', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured yet.',
      });
      return;
    }

    const mood = clampString(req.body?.mood, 80);
    const timeAvailable = clampString(req.body?.timeAvailable, 80);
    const topPriority = clampString(req.body?.topPriority, 300);
    const context = req.body?.context && typeof req.body.context === 'object' ? req.body.context : {};

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        input: `Faith's Daily Check-in:\n- Feeling: ${mood}\n- Time available: ${timeAvailable}\n- Biggest priority: ${topPriority}\n\nWorkspace snapshot: ${JSON.stringify(context).slice(0, 4000)}`,
        system_instruction: `${FAITH_VOICE_GUIDE}
Create a realistic, humane daily plan based on Faith's actual energy, available time, biggest priority, and real tasks/academic deadlines.
Never overload her. If she feels tired or exams are approaching, protect her rest and study time. Return JSON.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: { type: 'string' },
              steps: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    block: { type: 'string', description: 'Short duration like "25 min"' },
                    action: { type: 'string' },
                  },
                  required: ['block', 'action'],
                },
              },
              guardrailNote: { type: 'string', description: 'Brief reminder protecting academics, rest, or focus.' },
            },
            required: ['headline', 'steps', 'guardrailNote'],
          },
        },
      });

      res.json(JSON.parse(interaction.output_text?.trim() || '{}'));
    } catch (error) {
      console.error('Check-in plan Gemini error:', error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Anti-Procrastination Coach
  app.post('/api/gemini/procrastination', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured yet.',
      });
      return;
    }

    const avoiding = clampString(req.body?.avoiding, 600);
    const whyStuck = clampString(req.body?.whyStuck, 400);

    if (!avoiding) {
      res.status(400).json({ error: 'Tell me what you are avoiding so I can help break it down.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        input: `Faith clicked "I'M PROCRASTINATING".\nWhat she is avoiding: ${avoiding}\nWhat makes it feel heavy right now: ${whyStuck || 'Not specified'}`,
        system_instruction: `${FAITH_VOICE_GUIDE}
Be honest and firm, warm and grounded — NEVER shame her.
1. Give one short, honest, gentle reality check.
2. Identify the single smallest 2-minute physical first action.
3. Break the task into 3–4 small, concrete steps.
4. Suggest a short starter focus session (5, 10, or 15 minutes).
5. Give one short sentence to nudge her to press Start.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              honestNote: { type: 'string' },
              smallestFirstAction: { type: 'string' },
              steps: { type: 'array', items: { type: 'string' } },
              suggestedMinutes: { type: 'integer' },
              encouragement: { type: 'string' },
            },
            required: ['honestNote', 'smallestFirstAction', 'steps', 'suggestedMinutes', 'encouragement'],
          },
        },
      });

      res.json(JSON.parse(interaction.output_text?.trim() || '{}'));
    } catch (error) {
      console.error('Procrastination coach Gemini error:', error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 6. Monthly Growth Report Insights
  app.post('/api/gemini/monthly-report', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured yet.',
      });
      return;
    }

    const monthLabel = clampString(req.body?.monthLabel, 60);
    const summary = JSON.stringify(req.body?.data ?? {}).slice(0, 5000);

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        input: `Month: ${monthLabel}\nReal logged creator metrics & notes:\n${summary}\n\nProvide 3–4 grounded, practical suggestions for next month based strictly on the real data above.`,
        system_instruction: `${FAITH_VOICE_GUIDE}
Analyze only the real logged numbers and notes provided. Never fabricate statistics. Give 3–4 concrete, sustainable suggestions for next month that respect academics and consistency.`,
        store: false,
      });

      res.json({ suggestions: interaction.output_text ?? '' });
    } catch (error) {
      console.error('Monthly report Gemini error:', error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Vite dev middleware in development; static dist serving in production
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
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`THIS IS FAITH — CREATOR OS server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
