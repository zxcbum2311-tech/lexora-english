"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  RotateCcw,
  Volume2,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { previewRatingLabels, type ReviewRating } from "@/lib/srs";
import { speakText, type AccentCode } from "@/lib/speech";
import type { Card } from "@/lib/types";

interface FlashcardSessionProps {
  deckId: string;
  deckTitle: string;
  cards: Card[];
  onExit: () => void;
}

export function FlashcardSession({
  deckId,
  deckTitle,
  cards,
  onExit,
}: FlashcardSessionProps) {
  const { progressMap, recordCardReview, recordStudySession } = useApp();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [accent, setAccent] = useState<AccentCode>("en-US");
  const [goodCount, setGoodCount] = useState(0);
  const [done, setDone] = useState(false);
  const startedAtRef = useRef<number>(Date.now());

  const currentCard = cards[index];
  const labels = useMemo(
    () => (currentCard ? previewRatingLabels(progressMap[currentCard.id]) : null),
    [currentCard, progressMap]
  );

  const handleRate = useCallback(
    async (rating: ReviewRating) => {
      if (!currentCard) return;
      await recordCardReview(currentCard, rating);
      const nextGood = rating >= 3 ? goodCount + 1 : goodCount;
      setGoodCount(nextGood);

      if (index + 1 >= cards.length) {
        const duration = Math.max(
          5,
          Math.round((Date.now() - startedAtRef.current) / 1000)
        );
        await recordStudySession({
          deckId,
          mode: "flashcard",
          cardsStudied: cards.length,
          correctCount: nextGood,
          xpEarned: cards.length * 10 + nextGood * 5,
          durationSeconds: duration,
        });
        setDone(true);
      } else {
        setFlipped(false);
        setIndex((i) => i + 1);
      }
    },
    [
      cards.length,
      currentCard,
      deckId,
      goodCount,
      index,
      recordCardReview,
      recordStudySession,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (done) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (flipped && ["1", "2", "3", "4"].includes(e.key)) {
        void handleRate(Number(e.key) as ReviewRating);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [done, flipped, handleRate]);

  if (done) {
    const accuracy = Math.round((goodCount / Math.max(1, cards.length)) * 100);
    return (
      <div className="max-w-lg mx-auto py-10 text-center space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-accent-soft text-accent flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-2xl font-semibold">Hoàn thành phiên Flashcard</h2>
          <p className="text-sm text-ink-muted">
            {deckTitle} · {cards.length} thẻ · Ghi nhớ tốt {accuracy}%
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => {
              setIndex(0);
              setFlipped(false);
              setGoodCount(0);
              setDone(false);
              startedAtRef.current = Date.now();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-surface-subtle"
          >
            <RotateCcw className="w-4 h-4" />
            Học lại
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

  if (!currentCard) return null;

  const progressPct = Math.round(((index + 1) / cards.length) * 100);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={onExit}
          className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="truncate max-w-[180px] sm:max-w-xs">{deckTitle}</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-surface border border-border p-0.5 text-xs">
            {(["en-US", "en-GB"] as AccentCode[]).map((code) => (
              <button
                key={code}
                onClick={() => setAccent(code)}
                className={`px-2 py-1 rounded-md font-medium ${
                  accent === code
                    ? "bg-accent-soft text-accent"
                    : "text-ink-muted"
                }`}
              >
                {code === "en-US" ? "US" : "UK"}
              </button>
            ))}
          </div>
          <span className="text-xs font-medium text-ink-muted tabular-nums">
            {index + 1} / {cards.length}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
        <div
          className="h-full bg-accent transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* 3D Flip Card */}
      <div
        onClick={() => setFlipped((v) => !v)}
        role="button"
        tabIndex={0}
        className="perspective-1000 cursor-pointer select-none"
      >
        <div
          className={`relative w-full min-h-[320px] sm:min-h-[360px] transition-transform duration-500 transform-style-3d ${
            flipped ? "rotate-y-180" : ""
          }`}
        >
          {/* Front */}
          <div className="absolute inset-0 backface-hidden rounded-3xl bg-surface border border-border p-8 flex flex-col items-center justify-center text-center gap-4">
            {currentCard.part_of_speech && (
              <span className="text-xs italic text-ink-muted">
                {currentCard.part_of_speech}
              </span>
            )}
            <div className="font-serif text-4xl sm:text-5xl font-medium tracking-tight">
              {currentCard.term}
            </div>
            {currentCard.phonetic && (
              <div className="text-sm text-ink-muted">{currentCard.phonetic}</div>
            )}
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speakText(currentCard.term, { accent, rate: 0.95 });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent-soft text-accent text-xs font-medium hover:opacity-90"
              >
                <Volume2 className="w-4 h-4" />
                Nghe phát âm
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speakText(currentCard.term, { accent, rate: 0.65 });
                }}
                className="px-3 py-2 rounded-xl border border-border text-xs font-medium text-ink-muted hover:text-ink"
              >
                0.7x chậm
              </button>
            </div>
            <div className="text-xs text-ink-muted pt-4">
              Chạm vào thẻ hoặc nhấn Space để xem nghĩa
            </div>
          </div>

          {/* Back */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-surface border border-accent/40 p-8 flex flex-col items-center justify-center text-center gap-4">
            <div className="text-xs font-medium text-accent">
              {currentCard.term}
            </div>
            <div className="text-2xl sm:text-3xl font-semibold tracking-tight">
              {currentCard.meaning}
            </div>
            {currentCard.example && (
              <div className="max-w-md space-y-1.5 pt-2">
                <p className="font-serif text-base sm:text-lg text-ink leading-relaxed">
                  “{currentCard.example}”
                </p>
                {currentCard.example_translation && (
                  <p className="text-xs text-ink-muted">
                    {currentCard.example_translation}
                  </p>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakText(currentCard.example, { accent, rate: 0.95 });
                  }}
                  className="inline-flex items-center gap-1.5 mt-1 px-3 py-1.5 rounded-lg bg-surface-subtle text-xs font-medium text-ink-muted hover:text-ink"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Nghe câu ví dụ
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SRS Rating Bar */}
      {flipped && labels ? (
        <div className="grid grid-cols-4 gap-2.5">
          {(
            [
              { r: 1 as ReviewRating, title: "Quên", style: "border-red-500/30 hover:bg-red-500/10 text-red-600 dark:text-red-400" },
              { r: 2 as ReviewRating, title: "Khó", style: "border-warm/40 hover:bg-warm-soft text-warm" },
              { r: 3 as ReviewRating, title: "Tốt", style: "border-accent/40 hover:bg-accent-soft text-accent" },
              { r: 4 as ReviewRating, title: "Rất dễ", style: "border-border hover:bg-surface-subtle text-ink" },
            ]
          ).map((btn) => (
            <button
              key={btn.r}
              onClick={() => void handleRate(btn.r)}
              className={`rounded-2xl bg-surface border py-3 px-2 text-center transition-colors ${btn.style}`}
            >
              <div className="text-sm font-semibold">{btn.title}</div>
              <div className="text-[11px] opacity-75 mt-0.5">{labels[btn.r]}</div>
            </button>
          ))}
        </div>
      ) : (
        <button
          onClick={() => setFlipped(true)}
          className="w-full py-3.5 rounded-2xl bg-accent text-accent-ink text-sm font-medium hover:opacity-90"
        >
          Lật thẻ xem đáp án
        </button>
      )}
    </div>
  );
}
