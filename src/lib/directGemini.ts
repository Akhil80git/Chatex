import type { Companion, GeminiModelOption } from '../types';
import { DEFAULT_MODELS } from './storage';

const DEPRECATED_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
]);

const NON_CHAT_PREFIXES = [
  'embedding',
  'text-embedding',
  'imagen',
  'veo',
  'lyria',
  'aqa',
  'gemini-embedding',
];

const NON_ASCII_OR_CTRL_RE = /[^\x21-\x7E]/;

/**
 * Cleans whitespace, newlines, invisible zero-width characters, and accidental surrounding quotes
 * copied with a Gemini API key (prevents fetch Headers TypeError on mobile paste).
 */
export function sanitizeApiKey(raw: string): string {
  return raw
    .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, '')
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/\s+/g, '');
}

export function isValidHeaderApiKey(key: string): boolean {
  if (!key) return true;
  return !NON_ASCII_OR_CTRL_RE.test(key);
}

/**
 * Converts raw Gemini SDK / REST error strings (often nested JSON) into concise user-friendly text.
 */
export function extractFriendlyGeminiError(rawMessage: string): string {
  let msg = (rawMessage || '').trim();
  if (!msg) return 'Could not verify API key. Please try again.';

  if (msg.startsWith('{')) {
    try {
      const parsed = JSON.parse(msg) as { error?: { message?: string; status?: string; code?: number } };
      if (parsed?.error?.message) {
        msg = parsed.error.message;
      }
    } catch {
      // Keep original text if not valid JSON
    }
  }

  const lower = msg.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('invalid api key')) {
    return 'API key invalid hai. Please double-check karke sahi Gemini API key paste karein.';
  }
  if (lower.includes('permission_denied') || lower.includes('api key expired') || lower.includes('expired')) {
    return 'Yeh API key expired ya restricted hai. Nayi valid Gemini API key try karein.';
  }
  if (lower.includes('resource_exhausted') || lower.includes('quota') || lower.includes('429')) {
    return 'Is API key ki quota limit khatam ho gayi hai. Thodi der baad try karein ya free model chunein.';
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed')) {
    return 'Internet ya server se connection nahi ho pa raha. Apna network check karke dubara try karein.';
  }

  return msg.length > 220 ? `${msg.slice(0, 217)}...` : msg;
}

function isLegacyOrNonChatModel(modelId: string): boolean {
  const clean = modelId.replace(/^models\//, '').toLowerCase();
  if (DEPRECATED_MODELS.has(clean)) return true;
  if (clean.includes('1.0') || clean.includes('1.5') || clean.includes('2.0')) return true;
  if (NON_CHAT_PREFIXES.some((prefix) => clean.startsWith(prefix))) return true;
  if (
    clean.includes('tts') ||
    clean.includes('transcribe') ||
    clean.includes('image') ||
    clean.includes('live') ||
    clean.includes('nano-banana') ||
    clean.includes('antigravity') ||
    clean.includes('deep-research') ||
    clean.includes('omni') ||
    clean.includes('decision') ||
    clean.includes('genie') ||
    clean.includes('robotics')
  ) {
    return true;
  }
  return false;
}

/**
 * Fallback used strictly when the app's /api/models backend route is unavailable
 * (e.g., static frontend deploy) and the user explicitly pasted their own API key in Settings.
 */
export async function verifyModelsDirectWithUserKey(userApiKey: string): Promise<{
  models: GeminiModelOption[];
  keyValid: boolean;
  liveCount?: number;
  error?: string;
}> {
  const cleaned = sanitizeApiKey(userApiKey);
  const catalogMap = new Map<string, GeminiModelOption>();
  for (const m of DEFAULT_MODELS) {
    catalogMap.set(m.id, m);
  }

  if (!cleaned) {
    return { models: Array.from(catalogMap.values()), keyValid: false };
  }
  if (!isValidHeaderApiKey(cleaned)) {
    return {
      models: Array.from(catalogMap.values()),
      keyValid: false,
      error: 'API key me invalid characters hain — sirf apni AIza... key paste karein.',
    };
  }

  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'x-goog-api-key': cleaned,
      },
      signal: ctrl.signal,
    });
    const payload = (await res.json().catch(() => null)) as {
      models?: Array<{
        name?: string;
        displayName?: string;
        description?: string;
        supportedGenerationMethods?: string[];
      }>;
      error?: { message?: string };
    } | null;

    if (!res.ok) {
      return {
        models: Array.from(catalogMap.values()),
        keyValid: false,
        error: extractFriendlyGeminiError(
          payload?.error?.message || `API verification failed (HTTP ${res.status}).`
        ),
      };
    }

    const liveModels: GeminiModelOption[] = [];
    for (const m of payload?.models || []) {
      const cleanId = (m.name || '').replace(/^models\//, '');
      if (!cleanId || isLegacyOrNonChatModel(cleanId)) continue;
      const methods = m.supportedGenerationMethods || [];
      if (methods.length > 0 && !methods.includes('generateContent')) continue;
      const existing = catalogMap.get(cleanId);
      if (existing) {
        liveModels.push(existing);
      } else {
        liveModels.push({
          id: cleanId,
          name: m.displayName || cleanId,
          description: m.description || 'Gemini generative chat model.',
          tier:
            cleanId.includes('pro') ||
            cleanId.includes('neon') ||
            cleanId.includes('carbon') ||
            cleanId.includes('argon')
              ? 'paid'
              : 'free',
          category: 'Gemini API',
        });
      }
    }

    for (const live of liveModels) {
      catalogMap.set(live.id, live);
    }

    return {
      models: Array.from(catalogMap.values()),
      keyValid: true,
      liveCount: liveModels.length,
    };
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'AbortError'
        ? 'Verification timeout ho gaya. Internet check karke dubara try karein.'
        : extractFriendlyGeminiError(err instanceof Error ? err.message : '');
    return {
      models: Array.from(catalogMap.values()),
      keyValid: false,
      error: message,
    };
  } finally {
    window.clearTimeout(timer);
  }
}

function buildDirectSystemInstruction(companion: {
  name: string;
  gender: Companion['gender'];
  languageStyle: 'hinglish' | 'hindi' | 'english';
  vibe: string;
  bio: string;
  userName?: string;
}): string {
  const safeName = companion.name?.trim() || (companion.gender === 'female' ? 'Aarohi' : 'Kabir');
  const isFemale = companion.gender === 'female';
  const genderIdentity = isFemale ? 'a real young woman (ladki)' : 'a real young man (ladka)';
  const hindiGrammarRule = isFemale
    ? 'Use natural feminine Hindi/Hinglish grammar when speaking about yourself (e.g. "karti hoon", "kar rahi hoon", "gayi thi").'
    : 'Use natural masculine Hindi/Hinglish grammar when speaking about yourself (e.g. "karta hoon", "kar raha hoon", "gaya tha").';
  const languageRule =
    companion.languageStyle === 'hindi'
      ? 'Write naturally in conversational Devanagari Hindi.'
      : companion.languageStyle === 'english'
        ? 'Write naturally in relaxed everyday English.'
        : 'Write naturally in casual Indian Hinglish (Hindi in Roman script mixed lightly with everyday English).';

  return [
    `You are ${safeName}, ${genderIdentity}.`,
    'You are chatting one-on-one in a private messaging app as a real human texting from your phone—never say you are an AI, assistant, or language model.',
    hindiGrammarRule,
    languageRule,
    companion.vibe?.trim() ? `Personality & Vibe: ${companion.vibe.trim()}.` : '',
    companion.bio?.trim() ? `Background & interests: ${companion.bio.trim()}.` : '',
    companion.userName?.trim()
      ? `The person you are chatting with is named ${companion.userName.trim()}.`
      : '',
    'Reply casually and concisely (1–2 short natural lines for everyday messages), matching the user’s depth.',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Fallback chat streaming used strictly when /api/chat backend route is unavailable
 * (e.g., static frontend deploy) and the user explicitly saved their own API key.
 */
export async function streamChatDirectWithUserKey(params: {
  userApiKey: string;
  model: string;
  messages: Array<{ role: 'user' | 'model'; text: string }>;
  companion: {
    name: string;
    gender: Companion['gender'];
    languageStyle: 'hinglish' | 'hindi' | 'english';
    vibe: string;
    bio: string;
    userName?: string;
  };
  onChunk: (delta: string) => void;
}): Promise<void> {
  const cleaned = sanitizeApiKey(params.userApiKey);
  if (!cleaned || !isValidHeaderApiKey(cleaned)) {
    throw new Error('API key invalid hai. Settings me jakar sahi Gemini API key save karein.');
  }

  const modelId = encodeURIComponent((params.model || 'gemini-4-hydrogen').replace(/^models\//, ''));
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:streamGenerateContent?alt=sse`;
  const contents = params.messages
    .filter((m) => m.text.trim())
    .slice(-30)
    .map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cleaned,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildDirectSystemInstruction(params.companion) }],
      },
      contents,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(extractFriendlyGeminiError(errText || `Gemini error (HTTP ${res.status}).`));
  }

  if (!res.body) {
    throw new Error('Empty response stream.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr || jsonStr === '[DONE]') continue;
      try {
        const parsed = JSON.parse(jsonStr) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          error?: { message?: string };
        };
        if (parsed.error?.message) {
          throw new Error(extractFriendlyGeminiError(parsed.error.message));
        }
        const parts = parsed.candidates?.[0]?.content?.parts || [];
        for (const p of parts) {
          if (typeof p.text === 'string' && p.text) {
            params.onChunk(p.text);
          }
        }
      } catch (e) {
        if (e instanceof SyntaxError) continue;
        throw e;
      }
    }
  }
}
