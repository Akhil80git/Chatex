import type { TranslationMode } from '../types';
import {
  devanagariToHinglish,
  hasDevanagari,
  isUntranslatableText,
  looksLikeHinglish,
  runFreeTranslationPipeline,
} from './translationCore';
import { isValidHeaderApiKey, sanitizeApiKey } from './directGemini';

export { devanagariToHinglish, hasDevanagari, isUntranslatableText, looksLikeHinglish };

export interface TranslateOptions {
  apiKey?: string;
  recentContext?: string[];
}

const clientCache = new Map<string, { text: string; translated: boolean }>();

function setClientCache(key: string, value: { text: string; translated: boolean }) {
  if (clientCache.size >= 400) {
    const oldest = clientCache.keys().next().value;
    if (oldest !== undefined) clientCache.delete(oldest);
  }
  clientCache.set(key, value);
}

async function serverTranslate(
  text: string,
  targetMode: Exclude<TranslationMode, 'off'>,
  options?: TranslateOptions
): Promise<{ text: string; translated: boolean } | null> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 6500);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const trimmedKey = options?.apiKey ? sanitizeApiKey(options.apiKey) : '';
    if (trimmedKey && isValidHeaderApiKey(trimmedKey)) {
      headers['x-gemini-api-key'] = trimmedKey;
    }

    const res = await fetch('/api/translate', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        text,
        targetMode,
        recentContext: options?.recentContext?.slice(-3),
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { translatedText?: string; translated?: boolean };
    const out = typeof data.translatedText === 'string' ? data.translatedText.trim() : '';
    if (!out) return null;
    return {
      text: out,
      translated: typeof data.translated === 'boolean' ? data.translated : out !== text.trim(),
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function translateFree(
  text: string,
  targetMode: TranslationMode,
  options?: TranslateOptions
): Promise<{ text: string; translated: boolean }> {
  const clean = text.trim();
  if (!clean || targetMode === 'off' || isUntranslatableText(clean)) {
    return { text, translated: false };
  }

  const hasContext = Boolean(options?.recentContext && options.recentContext.length > 0);
  const cacheable = !hasContext || clean.length >= 24;
  const cacheKey = `${options?.apiKey?.trim() ? 'k' : 's'}::${targetMode}::${clean}`;

  if (cacheable) {
    const cached = clientCache.get(cacheKey);
    if (cached) return cached;
  }

  // Prefer server /api/translate first (uses Gemini 4 Hydrogen when available, otherwise shared accurate pipeline)
  const fromServer = await serverTranslate(text, targetMode, options);
  if (fromServer) {
    if (cacheable) setClientCache(cacheKey, fromServer);
    return fromServer;
  }

  // Offline / fallback directly from the browser using the exact same shared core
  const fromBrowser = await runFreeTranslationPipeline(text, targetMode, 'gtx');
  if (cacheable && fromBrowser.translated) {
    setClientCache(cacheKey, fromBrowser);
  }
  return fromBrowser;
}
