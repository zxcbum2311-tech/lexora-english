"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Volume2,
  XCircle,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { speakText } from "@/lib/speech";
import type { Card } from "@/lib/types";

interface QuizSessionProps {
  deckId: string;
  deckTitle: string;
  cards: Card[];
  onExit: () => void;
}

interface QuizQuestion {
  card: Card;
  direction: "en-to-vi" | "vi-to-en";
  options: string[];
  correctAnswer: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function QuizSession({
  deckId,
  deckTitle,
  cards,
  onExit,
}: QuizSessionProps) {
  const { recordCardReview, recordStudySession } = useApp();
  const [seed, setSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);
  const startedAtRef = useRef<number>(Date.now());

  const questions = useMemo<QuizQuestion[]>(() => {
    void seed;
    const ordered = shuffle(cards);
    return ordered.map((card, i) => {
      const direction: "en-to-vi" | "vi-to-en" =
        i % 2 === 0 ? "en-to-vi" : "vi-to-en";
      const correctAnswer =
        direction === "en-to-vi" ? card.meaning : card.term;
      const distractors = shuffle(
        cards
          .filter((c) => c.id !== card.id)
          .map((c) => (direction === "en-to-vi" ? c.meaning : c.term))
      ).slice(0, 3);

      return {
        card,
        direction,
        options: shuffle([correctAnswer, ...distractors]),
        correctAnswer,
      };
    });
  }, [cards, seed]);

  const current = questions[index];

  const handleSelect = async (option: string) => {
    if (selected !== null || !current) return;
    setSelected(option);
    const isCorrect = option === current.correctAnswer;
    if (isCorrect) setCorrectCount((c) => c + 1);
    await recordCardReview(current.card, isCorrect ? 3 : 1);
  };

  const handleNext = async () => {
    if (index + 1 >= questions.length) {
      const duration = Math.max(
        5,
        Math.round((Date.now() - startedAtRef.current) / 1000)
      );
      await recordStudySession({
        deckId,
        mode: "quiz",
        cardsStudied: questions.length,
        correctCount,
        xpEarned: correctCount * 15 + 10,
        durationSeconds: duration,
      });
      setDone(true);
    } else {
      setSelected(null);
      setIndex((i) => i + 1);
    }
  };

  if (done) {
    const acc = Math.round((correctCount / Math.max(1, questions.length)) * 100);
    return (
      <div className="max-w-lg mx-auto py-10 text-center space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-accent-soft text-accent flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-2xl font-semibold">Hoàn thành bài trắc nghiệm</h2>
          <p className="text-sm text-ink-muted">
            Đúng {correctCount}/{questions.length} câu ({acc}%) · +{correctCount * 15 + 10} XP
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => {
              setSeed((s) => s + 1);
              setIndex(0);
              setSelected(null);
              setCorrectCount(0);
              setDone(false);
              startedAtRef.current = Date.now();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-surface-subtle"
          >
            <RotateCcw className="w-4 h-4" />
            Làm lại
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

  const pct = Math.round(((index + 1) / questions.length) * 100);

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
          Câu {index + 1} / {questions.length}
        </span>
      </div>

      <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
        <div
          className="h-full bg-accent transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="rounded-3xl bg-surface border border-border p-7 space-y-6">
        <div className="space-y-2 text-center">
          <div className="text-xs text-ink-muted">
            {current.direction === "en-to-vi"
              ? "Chọn nghĩa đúng của từ sau"
              : "Chọn từ tiếng Anh tương ứng"}
          </div>

          <div
            className={
              current.direction === "en-to-vi"
                ? "font-serif text-3xl sm:text-4xl font-medium"
                : "text-xl sm:text-2xl font-semibold"
            }
          >
            {current.direction === "en-to-vi"
              ? current.card.term
              : current.card.meaning}
          </div>

          {current.direction === "en-to-vi" && (
            <div className="flex items-center justify-center gap-2 pt-1">
              {current.card.phonetic && (
                <span className="text-xs text-ink-muted">
                  {current.card.phonetic}
                </span>
              )}
              <button
                onClick={() => speakText(current.card.term)}
                className="p-1.5 rounded-lg bg-accent-soft text-accent"
                aria-label="Nghe phát âm"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {current.options.map((opt) => {
            const isChosen = selected === opt;
            const isCorrect = opt === current.correctAnswer;
            let stateStyle =
              "border-border bg-canvas hover:border-accent text-ink";
            if (selected !== null) {
              if (isCorrect) {
                stateStyle =
                  "border-accent bg-accent-soft text-accent font-medium";
              } else if (isChosen && !isCorrect) {
                stateStyle =
                  "border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400";
              } else {
                stateStyle = "border-border bg-canvas opacity-55";
              }
            }

            return (
              <button
                key={opt}
                disabled={selected !== null}
                onClick={() => void handleSelect(opt)}
                className={`w-full text-left px-4 py-3.5 rounded-2xl border text-sm transition-colors flex items-center justify-between gap-3 ${stateStyle}`}
              >
                <span>{opt}</span>
                {selected !== null && isCorrect && (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                {selected !== null && isChosen && !isCorrect && (
                  <XCircle className="w-4 h-4 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {selected !== null && (
          <div className="pt-2 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-ink-muted">
              {current.card.example ? (
                <span>Ví dụ: “{current.card.example}”</span>
              ) : (
                <span>
                  {current.card.term} — {current.card.meaning}
                </span>
              )}
            </div>
            <button
              onClick={() => void handleNext()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-accent-ink text-sm font-medium shrink-0"
            >
              {index + 1 >= questions.length ? "Xem kết quả" : "Câu tiếp theo"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
