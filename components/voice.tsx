"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SPEAK_LANGS, langForText, pickVoice, speakable, type SpeechLang } from "@/lib/speech";
import { UI, type UiLang } from "@/lib/ui-strings";

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

function recognitionCtor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** "Speak instead" for people who find typing hard: the browser turns speech into text in the box. */
export function SpeakButton({ onText, disabled, ui = "en" }: { onText: (t: string) => void; disabled?: boolean; ui?: UiLang }) {
  const t = UI[ui];
  const [supported, setSupported] = useState(false);
  const [lang, setLang] = useState<SpeechLang>(ui === "bn" ? "bn-IN" : "hi-IN");
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);

  useEffect(() => setSupported(recognitionCtor() !== null), []);
  useEffect(() => {
    if (ui !== "en") setLang(ui === "bn" ? "bn-IN" : "hi-IN");
  }, [ui]);
  if (!supported) return null;

  function toggle() {
    if (listening) return rec.current?.stop();
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = lang;
    r.interimResults = true;
    r.continuous = true;
    r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0].transcript).join(" "));
    r.onerror = (e) => setNote(e.error === "not-allowed" ? t.micDenied : t.micFail);
    r.onend = () => setListening(false);
    rec.current = r;
    setNote(null);
    setListening(true);
    r.start();
  }

  return (
    <span className="flex items-center gap-2">
      <label className="sr-only" htmlFor="speak-lang">
        {t.speakLang}
      </label>
      <select
        id="speak-lang"
        className="h-8 rounded-md border bg-background px-2 text-sm"
        value={lang}
        disabled={listening || disabled}
        onChange={(e) => setLang(e.target.value as SpeechLang)}
      >
        {SPEAK_LANGS.map((l) => (
          <option key={l.tag} value={l.tag}>
            {l.label}
          </option>
        ))}
      </select>
      <Button type="button" variant={listening ? "destructive" : "outline"} size="sm" onClick={toggle} disabled={disabled} aria-pressed={listening}>
        {listening ? t.stop : t.speak}
      </Button>
      {note && (
        <span role="status" className="text-sm text-muted-foreground">
          {note}
        </span>
      )}
    </span>
  );
}

/** Reads the reply aloud in its own language, for people who can't easily read it. */
export function ReadAloud({ text, ui = "en" }: { text: string; ui?: UiLang }) {
  const t = UI[ui];
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);
  if (!supported) return null;

  function toggle() {
    const s = window.speechSynthesis;
    if (speaking) {
      s.cancel();
      return setSpeaking(false);
    }
    const tag = langForText(text);
    const u = new SpeechSynthesisUtterance(speakable(text));
    u.lang = tag;
    const v = pickVoice(s.getVoices(), tag);
    if (v) u.voice = v;
    setMissing(!v && tag !== "en-IN");
    u.rate = 0.95;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    s.speak(u);
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={toggle} aria-pressed={speaking}>
        {speaking ? t.stopReading : t.readAloud}
      </Button>
      {missing && <span className="self-center text-xs text-muted-foreground">{t.noVoice}</span>}
    </>
  );
}
