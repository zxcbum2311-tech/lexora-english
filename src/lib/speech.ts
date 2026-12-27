export type AccentCode = "en-US" | "en-GB";

export function speakText(
  text: string,
  options: { accent?: AccentCode; rate?: number } = {}
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const accent = options.accent ?? "en-US";
  utterance.lang = accent;
  utterance.rate = options.rate ?? 0.96;

  const voices = synth.getVoices();
  const preferred =
    voices.find((v) => v.lang === accent && /Google|Samantha|Daniel|Natural|Neural/i.test(v.name)) ??
    voices.find((v) => v.lang === accent) ??
    voices.find((v) => v.lang.startsWith("en"));

  if (preferred) {
    utterance.voice = preferred;
  }

  synth.speak(utterance);
}

export function normalizeEnglish(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, "'")
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface WordMatch {
  word: string;
  matched: boolean;
}

export function scoreTranscript(
  target: string,
  spoken: string
): { score: number; matches: WordMatch[] } {
  const targetWords = normalizeEnglish(target).split(" ").filter(Boolean);
  const spokenSet = new Set(normalizeEnglish(spoken).split(" ").filter(Boolean));

  if (targetWords.length === 0) return { score: 0, matches: [] };

  const matches: WordMatch[] = targetWords.map((word) => ({
    word,
    matched: spokenSet.has(word),
  }));

  const matchedCount = matches.filter((m) => m.matched).length;
  const score = Math.round((matchedCount / targetWords.length) * 100);
  return { score, matches };
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}
