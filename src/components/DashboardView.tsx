"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  Layers,
  Mic,
  Plus,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { isCardDue } from "@/lib/srs";
import type { AppView, Deck } from "@/lib/types";

interface DashboardViewProps {
  mode: "home" | "decks";
  onNavigate: (view: AppView) => void;
  onOpenCreateDeck: () => void;
  onOpenAuth: () => void;
}

export function DashboardView({
  mode,
  onNavigate,
  onOpenCreateDeck,
  onOpenAuth,
}: DashboardViewProps) {
  const { user, profile, decks, cardsByDeck, progressMap, sessions, loading } =
    useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>("Tất cả");

  const categories = useMemo(() => {
    const set = new Set<string>(["Tất cả"]);
    decks.forEach((d) => set.add(d.category));
    return Array.from(set);
  }, [decks]);

  const stats = useMemo(() => {
    const allCards = Object.values(cardsByDeck).flat();
    let dueCount = 0;
    let masteredCount = 0;
    for (const c of allCards) {
      const p = progressMap[c.id];
      if (isCardDue(p)) dueCount++;
      if (p?.status === "mastered") masteredCount++;
    }

    const today = new Date().toISOString().slice(0, 10);
    const studiedToday = sessions
      .filter((s) => s.studied_at.slice(0, 10) === today)
      .reduce((acc, s) => acc + s.cards_studied, 0);

    return {
      totalCards: allCards.length,
      dueCount,
      masteredCount,
      studiedToday,
    };
  }, [cardsByDeck, progressMap, sessions]);

  const filteredDecks = useMemo(() => {
    if (selectedCategory === "Tất cả") return decks;
    return decks.filter((d) => d.category === selectedCategory);
  }, [decks, selectedCategory]);

  const firstDueDeck = useMemo(() => {
    return (
      decks.find((d) =>
        (cardsByDeck[d.id] ?? []).some((c) => isCardDue(progressMap[c.id]))
      ) ?? decks[0]
    );
  }, [decks, cardsByDeck, progressMap]);

  const goalPct = Math.min(
    100,
    Math.round((stats.studiedToday / Math.max(1, profile.daily_goal)) * 100)
  );

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-52 rounded-lg bg-surface-subtle" />
        <div className="h-44 rounded-2xl bg-surface-subtle" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-36 rounded-2xl bg-surface-subtle" />
          <div className="h-36 rounded-2xl bg-surface-subtle" />
        </div>
      </div>
    );
  }

  const renderDeckCard = (deck: Deck) => {
    const cards = cardsByDeck[deck.id] ?? [];
    const due = cards.filter((c) => isCardDue(progressMap[c.id])).length;
    const mastered = cards.filter(
      (c) => progressMap[c.id]?.status === "mastered"
    ).length;
    const pct =
      cards.length > 0 ? Math.round((mastered / cards.length) * 100) : 0;

    return (
      <button
        key={deck.id}
        onClick={() => onNavigate({ name: "deck", deckId: deck.id })}
        className="group text-left rounded-2xl bg-surface border border-border p-5 transition-colors hover:border-accent/60 flex flex-col justify-between gap-4"
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-subtle text-ink-muted">
              {deck.category}
            </span>
            <span className="text-xs font-medium text-ink-muted">
              {deck.level}
            </span>
          </div>
          <h3 className="text-base font-semibold tracking-tight group-hover:text-accent transition-colors">
            {deck.title}
          </h3>
          {deck.description && (
            <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed">
              {deck.description}
            </p>
          )}
        </div>

        <div className="space-y-2 pt-2 border-t border-border/70">
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-muted">{cards.length} từ vựng</span>
            <span className="font-medium text-accent">
              {due > 0 ? `${due} cần ôn` : "Đã ôn xong"}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-8">
      {mode === "home" ? (
        <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Chào {profile.display_name}
              </h1>
              <p className="text-sm text-ink-muted mt-1">
                Học đều mỗi ngày 10 phút giúp ghi nhớ tự nhiên và phản xạ nhanh hơn.
              </p>
            </div>
            {!user && (
              <button
                onClick={onOpenAuth}
                className="self-start sm:self-auto px-3.5 py-2 rounded-xl border border-border bg-surface text-xs font-medium hover:border-accent transition-colors"
              >
                Đăng nhập để đồng bộ lên điện thoại
              </button>
            )}
          </div>

          {/* Hero Daily Study Launchpad */}
          <section className="rounded-2xl bg-surface border border-border p-6 sm:p-7">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 max-w-xl">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-accent bg-accent-soft px-3 py-1 rounded-full">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Lặp lại ngắt quãng SRS</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight leading-snug">
                  {stats.dueCount > 0
                    ? `Bạn có ${stats.dueCount} thẻ đến hạn ôn tập hôm nay`
                    : "Tuyệt vời, bạn đã hoàn thành các thẻ đến hạn hôm nay"}
                </h2>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Mục tiêu hôm nay: {stats.studiedToday}/{profile.daily_goal} lượt ôn ({goalPct}%).
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-2.5">
                  {firstDueDeck && (
                    <>
                      <button
                        onClick={() =>
                          onNavigate({
                            name: "study",
                            deckId: firstDueDeck.id,
                            mode: "flashcard",
                          })
                        }
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-accent-ink text-sm font-medium hover:opacity-90 transition-opacity"
                      >
                        <Layers className="w-4 h-4" />
                        Ôn Flashcard ngay
                      </button>
                      <button
                        onClick={() =>
                          onNavigate({
                            name: "study",
                            deckId: firstDueDeck.id,
                            mode: "speaking",
                          })
                        }
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-surface-subtle transition-colors"
                      >
                        <Mic className="w-4 h-4 text-accent" />
                        Luyện nói
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Compact Metrics */}
              <div className="grid grid-cols-3 lg:grid-cols-1 gap-3 lg:w-52 shrink-0">
                <div className="rounded-xl bg-canvas border border-border/80 px-4 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-warm-soft text-warm flex items-center justify-center shrink-0">
                    <Flame className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-lg font-semibold leading-none">
                      {profile.current_streak}
                    </div>
                    <div className="text-xs text-ink-muted mt-1">Ngày liên tiếp</div>
                  </div>
                </div>

                <div className="rounded-xl bg-canvas border border-border/80 px-4 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <Trophy className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-lg font-semibold leading-none">
                      {profile.total_xp}
                    </div>
                    <div className="text-xs text-ink-muted mt-1">Điểm XP</div>
                  </div>
                </div>

                <div className="rounded-xl bg-canvas border border-border/80 px-4 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-subtle text-ink flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-lg font-semibold leading-none">
                      {stats.masteredCount}/{stats.totalCards}
                    </div>
                    <div className="text-xs text-ink-muted mt-1">Đã thành thạo</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Learning Paths & Decks */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold tracking-tight">
                Lộ trình & Bộ từ của bạn
              </h2>
              <button
                onClick={() => onNavigate({ name: "decks" })}
                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                Xem tất cả
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {decks.slice(0, 6).map(renderDeckCard)}
            </div>
          </section>
        </>
      ) : (
        <>
          {/* Decks Library View */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                Thư viện bộ từ
              </h1>
              <p className="text-sm text-ink-muted mt-1">
                Chọn bộ từ có sẵn hoặc tự tạo bộ từ riêng theo mục tiêu học tập.
              </p>
            </div>
            <button
              onClick={onOpenCreateDeck}
              className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-ink text-sm font-medium hover:opacity-90"
            >
              <Plus className="w-4 h-4" />
              Tạo bộ từ mới
            </button>
          </div>

          {/* Category filter pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? "bg-accent text-accent-ink"
                    : "bg-surface border border-border text-ink-muted hover:text-ink"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredDecks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center space-y-3">
              <BookOpen className="w-8 h-8 text-ink-muted mx-auto" />
              <div className="text-sm font-medium">Chưa có bộ từ nào ở mục này</div>
              <button
                onClick={onOpenCreateDeck}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-accent-ink text-xs font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                Tạo bộ từ đầu tiên
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredDecks.map(renderDeckCard)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
