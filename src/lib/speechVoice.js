/**
 * Selects the best matching browser SpeechSynthesisVoice strictly for the active system language.
 * Falls back from `mr-IN` -> `mr` -> `hi-IN`/`hi` (Devanagari script) only for Marathi when no Marathi
 * OS voice pack is installed, and never falls back to English for Hindi or Marathi.
 */
export function selectVoiceForLocale(voices, language, speechLocale) {
  if (!Array.isArray(voices) || voices.length === 0) return null;

  const targetLocale = String(speechLocale || 'en-IN').toLowerCase();
  const targetLang = String(language || 'en').toLowerCase();

  const exactMatch = voices.find((v) => String(v.lang || '').toLowerCase() === targetLocale);
  if (exactMatch) return exactMatch;

  const langPrefixMatch = voices.find((v) =>
    String(v.lang || '').toLowerCase().startsWith(`${targetLang}-`) ||
    String(v.lang || '').toLowerCase() === targetLang
  );
  if (langPrefixMatch) return langPrefixMatch;

  if (targetLang === 'mr') {
    const devanagariFallback = voices.find((v) => {
      const l = String(v.lang || '').toLowerCase();
      return l === 'hi-in' || l === 'hi' || l.startsWith('hi-');
    });
    if (devanagariFallback) return devanagariFallback;
  }

  return null;
}

