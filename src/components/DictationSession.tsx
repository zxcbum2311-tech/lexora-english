"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  RotateCcw,
  Volume2,
  XCircle,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { normalizeEnglish, speakText } from "@/lib/speech";
import type { Card } from "@/lib/types";

interface DictationSessionProps {
  deckId: string;
  deckTitle: string;
  cards: Card[];
  onExit: () => void;
}

export function DictationSession({
  deckId,
  deckTitle,
  cards,
  onExit,
}: DictationSessionProps) {
  const { recordCardReview, recordStudySession } = useApp();
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState<"idle" | "correct" | "wrong">("idle");
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);
  const startedAtRef = useRef<number>(Date.now());
  const inputRef = useRef<HTMLInputElement>(null);

  const current = cards[index];

  useEffect(() => {
    if (current && !done) {
      speakText(current.term, { rate: 0.92 });
      inputRef.current?.focus();
    }
  }, [current, done]);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || checked !== "idle") return;
    const isCorrect =
      normalizeEnglish(input) === normalizeEnglish(current.term);
    setChecked(isCorrect ? "correct" : "wrong");
    if (isCorrect) setCorrectCount((c) => c + 1);
    await recordCardReview(current, isCorrect ? 3 : 1);
  };

  const handleNext = async () => {
    if (index + 1 >= cards.length) {
      const duration = Math.max(
        5,
        Math.round((Date.now() - startedAtRef.current) / 1000)
      );
      await recordStudySession({
        deckId,
        mode: "dictation",
        cardsStudied: cards.length,
        correctCount,
        xpEarned: correctCount * 15 + 15,
        durationSeconds: duration,
      });
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setInput("");
      setChecked("idle");
      setShowHint(false);
    }
  };

  if (done) {
    const acc = Math.round((correctCount / Math.max(1, cards.length)) * 100);
    return (
      <div className="max-w-lg mx-auto py-10 text-center space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-accent-soft text-accent flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-2xl font-semibold">Hoàn thành Nghe chép</h2>
          <p className="text-sm text-ink-muted">
            Chính xác {correctCount}/{cards.length} từ ({acc}%) · +{correctCount * 15 + 15} XP
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => {
              setIndex(0);
              setInput("");
              setChecked("idle");
              setShowHint(false);
              setCorrectCount(0);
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

      <div className="rounded-3xl bg-surface border border-border p-7 space-y-6">
        <div className="text-center space-y-3">
          <div className="text-xs text-ink-muted">
            Nghe và gõ lại từ tiếng Anh bạn nghe được
          </div>

          <div className="flex items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => speakText(current.term, { rate: 0.92 })}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-accent text-accent-ink text-sm font-medium hover:opacity-90"
            >
              <Volume2 className="w-4 h-4" />
              Nghe phát âm
            </button>
            <button
              type="button"
              onClick={() => speakText(current.term, { rate: 0.62 })}
              className="px-4 py-3 rounded-2xl border border-border text-sm font-medium text-ink-muted hover:text-ink"
            >
              Nghe chậm
            </button>
          </div>

          <div className="text-sm text-ink-muted">
            Nghĩa: <span className="text-ink font-medium">{current.meaning}</span>
          </div>

          {showHint && (
            <div className="text-xs text-accent font-mono">
              Gợi ý: {current.term.slice(0, 2)}
              {"•".repeat(Math.max(1, current.term.length - 2))}
            </div>
          )}
        </div>

        <form onSubmit={handleCheck} className="space-y-3">
          <input
            ref={inputRef}
            type="text"
            value={input}
            disabled={checked !== "idle"}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập từ tiếng Anh..."
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-2xl border border-border bg-canvas px-4 py-3.5 text-center font-serif text-xl outline-none focus:border-accent"
          />

          {checked === "idle" ? (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink"
              >
                <Eye className="w-3.5 h-3.5" />
                Xem gợi ý
              </button>
              <button
                type="submit"
                disabled={!input.trim()}
                className="px-5 py-2.5 rounded-xl bg-accent text-accent-ink text-sm font-medium disabled:opacity-50"
              >
                Kiểm tra
              </button>
            </div>
          ) : (
            <div
              className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                checked === "correct"
                  ? "bg-accent-soft border-accent/30 text-accent"
                  : "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {checked === "correct" ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                )}
                <div className="text-sm">
                  <div className="font-semibold">
                    {checked === "correct"
                      ? "Chính xác!"
                      : `Đáp án đúng: ${current.term}`}
                  </div>
                  {current.phonetic && (
                    <div className="text-xs opacity-80 mt-0.5">
                      {current.phonetic}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleNext()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-surface text-ink border border-border text-sm font-medium shrink-0"
              >
                {index + 1 >= cards.length ? "Hoàn thành" : "Từ tiếp theo"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
