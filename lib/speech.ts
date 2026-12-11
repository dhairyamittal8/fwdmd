// Voice helpers for the web app. Both features run in the browser with its built-in speech engines, so they cost
// nothing, need no key and send no audio to FwdMD. Where a browser lacks them the buttons simply don't appear.

export type SpeechLang = "hi-IN" | "bn-IN" | "en-IN";

export const SPEAK_LANGS: { tag: SpeechLang; label: string }[] = [
  { tag: "hi-IN", label: "हिन्दी" },
  { tag: "bn-IN", label: "বাংলা" },
  { tag: "en-IN", label: "English" },
];

/** Language tag for reading a reply aloud, from its script (Hinglish in Latin letters reads best with an Indian English voice). */
export function langForText(text: string): SpeechLang {
  const deva = (text.match(/[ऀ-ॿ]/g) ?? []).length;
  const beng = (text.match(/[ঀ-৿]/g) ?? []).length;
  if (deva === 0 && beng === 0) return "en-IN";
  return beng > deva ? "bn-IN" : "hi-IN";
}

type VoiceLike = { lang: string; name: string; localService?: boolean };

/** Best installed voice for a tag: exact match, then same language any region; on-device voices first. */
export function pickVoice<V extends VoiceLike>(voices: V[], tag: SpeechLang): V | undefined {
  const norm = (l: string) => l.replace("_", "-").toLowerCase();
  const base = tag.slice(0, 2);
  const rank = (v: V) => (norm(v.lang) === tag.toLowerCase() ? 0 : norm(v.lang).startsWith(base) ? 1 : 9) * 2 + (v.localService ? 0 : 1);
  const ok = voices.filter((v) => rank(v) < 18).sort((a, b) => rank(a) - rank(b));
  return ok[0];
}

/** Text to read aloud: drop links and the URL-only lines a reply ends with, keep everything else. */
export function speakable(reply: string): string {
  return reply
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}
