"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mic,
  MicOff,
  RotateCcw,
  Volume2,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  isSpeechRecognitionSupported,
  scoreTranscript,
  speakText,
  type WordMatch,
} from "@/lib/speech";
import type { Card } from "@/lib/types";

interface SpeakingSessionProps {
  deckId: string;
  deckTitle: string;
  cards: Card[];
  onExit: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function SpeakingSession({
  deckId,
  deckTitle,
  cards,
  onExit,
}: SpeakingSessionProps) {
  const { recordCardReview, recordStudySession } = useApp();
  const [index, setIndex] = useState(0);
  const [practiceTarget, setPracticeTarget] = useState<"term" | "example">("term");
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [result, setResult] = useState<{ score: number; matches: WordMatch[] } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [passedCount, setPassedCount] = useState(0);
  const [done, setDone] = useState(false);
  const startedAtRef = useRef<number>(Date.now());
  const recRef = useRef<SpeechRecognitionInstance | null>(null);

  const supported = useMemo(() => isSpeechRecognitionSupported(), []);
  const current = cards[index];

  const targetText =
    practiceTarget === "example" && current?.example
      ? current.example
      : current?.term ?? "";

  const startListening = () => {
    setErrorMsg(null);
    if (!supported) {
      setErrorMsg(
        "Trình duyệt này chưa hỗ trợ nhận diện giọng nói. Hãy dùng Chrome/Edge/Safari mới nhất."
      );
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript ?? "";
      setTranscript(spoken);
      const scored = scoreTranscript(targetText, spoken);
      setResult(scored);
      if (scored.score >= 70 && current) {
        void recordCardReview(current, 3);
      }
    };

    rec.onerror = (event) => {
      setListening(false);
      if (event.error === "not-allowed") {
        setErrorMsg("Bạn cần cấp quyền micro cho trình duyệt để luyện phát âm.");
      } else {
        setErrorMsg("Chưa nghe rõ giọng nói, bạn hãy nhấn micro và thử lại.");
      }
    };

    rec.onend = () => {
      setListening(false);
    };

    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const stopListening = () => {
    recRef.current?.stop();
    setListening(false);
  };

  const handleNext = async () => {
    const passedThis = (result?.score ?? 0) >= 70 ? 1 : 0;
    const nextPassed = passedCount + passedThis;
    setPassedCount(nextPassed);

    if (index + 1 >= cards.length) {
      const duration = Math.max(
        5,
        Math.round((Date.now() - startedAtRef.current) / 1000)
      );
      await recordStudySession({
        deckId,
        mode: "speaking",
        cardsStudied: cards.length,
        correctCount: nextPassed,
        xpEarned: nextPassed * 15 + 20,
        durationSeconds: duration,
      });
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setTranscript("");
      setResult(null);
      setErrorMsg(null);
      setPracticeTarget("term");
    }
  };

  if (done) {
    const acc = Math.round((passedCount / Math.max(1, cards.length)) * 100);
    return (
      <div className="max-w-lg mx-auto py-10 text-center space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-accent-soft text-accent flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-2xl font-semibold">Hoàn thành Luyện nói</h2>
          <p className="text-sm text-ink-muted">
            Đạt chuẩn {passedCount}/{cards.length} câu ({acc}%) · +{passedCount * 15 + 20} XP
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => {
              setIndex(0);
              setTranscript("");
              setResult(null);
              setPassedCount(0);
              setDone(false);
              startedAtRef.current = Date.now();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-surface-subtle"
          >
            <RotateCcw className="w-4 h-4" />
            Luyện lại
          </button>
          <button
            onClick={onExit}
            className="px-5 py-2.5 rounded-xl bg-accent text-accent-ink text-sm font-medium"
          >
            Quay về bộ từ
          </button>
        </div>
      </div>
    );
  }

  if (!current) return null;

  const pct = Math.round(((index + 1) / cards.length) * 100);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onExit}
          className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="truncate max-w-[200px]">{deckTitle}</span>
        </button>
        <span className="text-xs font-medium text-ink-muted tabular-nums">
          {index + 1} / {cards.length}
        </span>
      </div>

      <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
        <div
          className="h-full bg-accent transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="rounded-3xl bg-surface border border-border p-7 space-y-6 text-center">
        {/* Toggle word vs sentence shadowing */}
        {current.example && (
          <div className="inline-flex rounded-xl bg-surface-subtle p-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setPracticeTarget("term");
                setResult(null);
                setTranscript("");
              }}
              className={`px-3 py-1.5 rounded-lg font-medium ${
                practiceTarget === "term"
                  ? "bg-surface text-ink shadow-sm"
                  : "text-ink-muted"
              }`}
            >
              Đọc từ vựng
            </button>
            <button
              type="button"
              onClick={() => {
                setPracticeTarget("example");
                setResult(null);
                setTranscript("");
              }}
              className={`px-3 py-1.5 rounded-lg font-medium ${
                practiceTarget === "example"
                  ? "bg-surface text-ink shadow-sm"
                  : "text-ink-muted"
              }`}
            >
              Shadowing cả câu
            </button>
          </div>
        )}

        <div className="space-y-2">
          <div className="font-serif text-3xl sm:text-4xl font-medium leading-snug">
            {targetText}
          </div>
          {practiceTarget === "term" && current.phonetic && (
            <div className="text-sm text-ink-muted">{current.phonetic}</div>
          )}
          <div className="text-sm text-ink-muted">
            {practiceTarget === "example" && current.example_translation
              ? current.example_translation
              : current.meaning}
          </div>
        </div>

        {/* Listen & Record buttons */}
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => speakText(targetText, { rate: 0.9 })}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl border border-border text-sm font-medium hover:bg-surface-subtle"
          >
            <Volume2 className="w-4 h-4 text-accent" />
            Nghe mẫu
          </button>

          <button
            type="button"
            onClick={listening ? stopListening : startListening}
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-medium transition-all ${
              listening
                ? "bg-red-500 text-white animate-pulse"
                : "bg-accent text-accent-ink hover:opacity-90"
            }`}
          >
            {listening ? (
              <>
                <MicOff className="w-4 h-4" />
                Đang nghe... (Chạm để dừng)
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                Nhấn để đọc
              </>
            )}
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-warm-soft text-warm px-4 py-2.5 text-xs">
            {errorMsg}
          </div>
        )}

        {result && (
          <div className="rounded-2xl bg-canvas border border-border p-4 space-y-3 text-left">
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-muted">
                Bạn đã đọc: <strong className="text-ink">“{transcript}”</strong>
              </span>
              <span
                className={`text-sm font-semibold ${
                  result.score >= 70 ? "text-accent" : "text-warm"
                }`}
              >
                {result.score}% chính xác
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {result.matches.map((m, idx) => (
                <span
                  key={idx}
                  className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                    m.matched
                      ? "bg-accent-soft text-accent"
                      : "bg-red-500/10 text-red-600 dark:text-red-400"
                  }`}
                >
                  {m.word}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={() => void handleNext()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface-subtle text-ink text-sm font-medium hover:bg-accent hover:text-accent-ink transition-colors"
          >
            {index + 1 >= cards.length ? "Hoàn thành phiên" : "Tiếp theo"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
