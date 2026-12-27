"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  ChevronRight,
  Clock,
  Flame,
  Layers,
  Plus,
  Search,
  Trophy,
  User,
  Volume2,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { isCardDue } from "@/lib/srs";
import { speakText } from "@/lib/speech";
import type { AppView, Deck, LearningPath } from "@/lib/types";

interface DashboardViewProps {
  mode: "home" | "courses" | "path" | "created" | "decks" | "leaderboard";
  pathId?: string;
  onNavigate: (view: AppView) => void;
  onOpenCreateDeck: () => void;
  onOpenAuth: () => void;
}

function buildLearningPaths(decks: Deck[]): LearningPath[] {
  const ieltsDecks = decks
    .filter((d) => d.category === "IELTS" || d.category === "Business")
    .map((d) => d.id);
  const commDecks = decks
    .filter((d) => d.category === "Communication" || d.category === "Phrasal Verbs")
    .map((d) => d.id);
  const allPublic = decks.filter((d) => d.is_public).map((d) => d.id);

  const paths: LearningPath[] = [
    {
      id: "vocabulary-for-ielts",
      title: "Vocabulary For IELTS",
      subtitle: "Từ vựng học thuật & công sở trọng tâm cho Band 7.0+",
      author: "Lexora Studio",
      verified: true,
      category: "IELTS",
      level: "B2 – C1",
      deckIds: ieltsDecks.length > 0 ? ieltsDecks : allPublic,
      accentHue: "teal",
    },
    {
      id: "everyday-english-fluency",
      title: "Everyday English Fluency",
      subtitle: "Giao tiếp tự nhiên & cụm động từ bản xứ dùng mỗi ngày",
      author: "Lexora Studio",
      verified: true,
      category: "Communication",
      level: "A2 – B2",
      deckIds: commDecks.length > 0 ? commDecks : allPublic,
      accentHue: "amber",
    },
  ];

  const customDecks = decks.filter((d) => !d.is_public).map((d) => d.id);
  if (customDecks.length > 0) {
    paths.push({
      id: "my-personal-path",
      title: "Lộ trình cá nhân của bạn",
      subtitle: "Tổng hợp các bộ thẻ bạn đã tự tạo và lưu từ mục Tra từ",
      author: "Cá nhân",
      verified: false,
      category: "Custom",
      level: "Tùy chỉnh",
      deckIds: customDecks,
      accentHue: "indigo",
    });
  }

  return paths;
}

function PathEmblem({ hue }: { hue: LearningPath["accentHue"] }) {
  const ring =
    hue === "teal"
      ? "#2DD4BF"
      : hue === "amber"
      ? "#F59E0B"
      : "#818CF8";
  return (
    <svg
      viewBox="0 0 120 120"
      className="w-24 h-24 sm:w-28 sm:h-28 shrink-0"
      fill="none"
    >
      <circle cx="60" cy="60" r="42" fill={ring} fillOpacity="0.14" />
      <circle cx="60" cy="60" r="30" stroke={ring} strokeWidth="2.5" strokeOpacity="0.7" />
      <ellipse cx="60" cy="60" rx="14" ry="30" stroke={ring} strokeWidth="2" strokeOpacity="0.55" />
      <path d="M31 60H89" stroke={ring} strokeWidth="2" strokeOpacity="0.55" />
      <circle cx="92" cy="28" r="5" fill={ring} />
      <circle cx="24" cy="86" r="3" fill={ring} fillOpacity="0.6" />
    </svg>
  );
}

export function DashboardView({
  mode,
  pathId,
  onNavigate,
  onOpenCreateDeck,
}: DashboardViewProps) {
  const { user, profile, decks, cardsByDeck, progressMap, sessions, loading } =
    useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tất cả");

  const paths = useMemo(() => buildLearningPaths(decks), [decks]);

  const stats = useMemo(() => {
    const allCards = Object.values(cardsByDeck).flat();
    let dueCount = 0;
    for (const c of allCards) {
      if (isCardDue(progressMap[c.id])) dueCount++;
    }
    return { totalCards: allCards.length, dueCount };
  }, [cardsByDeck, progressMap]);

  const firstDueDeck = useMemo(() => {
    return (
      decks.find((d) =>
        (cardsByDeck[d.id] ?? []).some((c) => isCardDue(progressMap[c.id]))
      ) ?? decks[0]
    );
  }, [decks, cardsByDeck, progressMap]);

  const lastStudyLabel = useMemo(() => {
    if (sessions.length === 0) return "Chưa học";
    const diffMs = Date.now() - new Date(sessions[0].studied_at).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return `${Math.max(1, mins)} phút trước`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    return `${days} ngày trước`;
  }, [sessions]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const matchedDecks = decks.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q)
    );
    const matchedCards = Object.values(cardsByDeck)
      .flat()
      .filter(
        (c) =>
          c.term.toLowerCase().includes(q) ||
          c.meaning.toLowerCase().includes(q)
      )
      .slice(0, 6);
    return { matchedDecks, matchedCards };
  }, [searchQuery, decks, cardsByDeck]);

  const categories = useMemo(() => {
    const set = new Set<string>(["Tất cả"]);
    decks.forEach((d) => set.add(d.category));
    return Array.from(set);
  }, [decks]);

  if (loading) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-11 rounded-xl bg-surface-subtle" />
        <div className="h-12 rounded-xl bg-surface-subtle" />
        <div className="h-44 rounded-2xl bg-surface-subtle" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="h-32 rounded-2xl bg-surface-subtle" />
          <div className="h-32 rounded-2xl bg-surface-subtle" />
          <div className="h-32 rounded-2xl bg-surface-subtle" />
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
        className="group text-left rounded-2xl bg-surface border border-border p-4.5 p-5 transition-colors hover:border-accent/60 flex flex-col justify-between gap-4"
      >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-ink-muted bg-surface-subtle px-2 py-0.5 rounded-md">
              {deck.category}
            </span>
            <span className="text-[11px] font-medium text-ink-muted">
              {deck.level}
            </span>
          </div>
          <h3 className="text-sm sm:text-base font-semibold tracking-tight group-hover:text-accent transition-colors line-clamp-2">
            {deck.title}
          </h3>
        </div>

        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-muted">{cards.length} từ</span>
            <span className="text-accent font-medium">
              {due > 0 ? `${due} cần ôn` : "Đã thuộc"}
            </span>
          </div>
          <div className="h-1 w-full rounded-full bg-surface-subtle overflow-hidden">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </button>
    );
  };

  const renderFeaturedPathCard = (path: LearningPath) => {
    return (
      <button
        key={path.id}
        onClick={() => onNavigate({ name: "path", pathId: path.id })}
        className="w-full group text-left rounded-2xl bg-surface border border-border p-6 transition-colors hover:border-accent/60 flex items-center justify-between gap-6"
      >
        <div className="space-y-5 min-w-0 flex-1">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-lg sm:text-xl font-semibold tracking-tight group-hover:text-accent transition-colors truncate">
                {path.title}
              </h3>
              {path.verified && (
                <BadgeCheck className="w-5 h-5 text-accent shrink-0" />
              )}
            </div>
            <p className="text-xs sm:text-sm text-ink-muted line-clamp-1">
              {path.subtitle}
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
              <span className="font-medium text-ink/90">EN — VI</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Học lần cuối: {lastStudyLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-subtle text-xs text-ink-muted font-medium">
                <Layers className="w-3.5 h-3.5" />
                {path.deckIds.length} Bộ thẻ
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-subtle text-xs text-ink-muted font-medium">
                <User className="w-3.5 h-3.5" />
                {path.author}
              </span>
            </div>
          </div>
        </div>

        <div className="hidden sm:block">
          <PathEmblem hue={path.accentHue} />
        </div>
      </button>
    );
  };

  // --- Learning Path Detail View ---
  if (mode === "path") {
    const activePath = paths.find((p) => p.id === pathId) ?? paths[0];
    const pathDecks = decks.filter((d) => activePath?.deckIds.includes(d.id));
    return (
      <div className="space-y-6">
        <button
          onClick={() => onNavigate({ name: "courses" })}
          className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" />
          Tất cả khoá học
        </button>

        {activePath && (
          <div className="rounded-2xl bg-surface border border-border p-6 flex items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">
                  {activePath.title}
                </h1>
                {activePath.verified && (
                  <BadgeCheck className="w-5 h-5 text-accent" />
                )}
              </div>
              <p className="text-sm text-ink-muted">{activePath.subtitle}</p>
              <div className="flex items-center gap-2 pt-1 text-xs text-ink-muted">
                <span className="px-2.5 py-1 rounded-lg bg-surface-subtle">
                  {pathDecks.length} Bộ thẻ
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-surface-subtle">
                  Trình độ {activePath.level}
                </span>
              </div>
            </div>
            <div className="hidden sm:block">
              <PathEmblem hue={activePath.accentHue} />
            </div>
          </div>
        )}

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-ink-muted">
            Các bộ thẻ trong lộ trình
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pathDecks.map(renderDeckCard)}
          </div>
        </div>
      </div>
    );
  }

  // --- Courses (All Learning Paths + All Decks) ---
  if (mode === "courses" || mode === "decks") {
    const filteredDecks =
      selectedCategory === "Tất cả"
        ? decks
        : decks.filter((d) => d.category === selectedCategory);

    return (
      <div className="space-y-7">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
              Khoá học & Lộ trình
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted mt-1">
              Chọn lộ trình bài bản hoặc luyện nhanh theo từng chủ đề.
            </p>
          </div>
          <button
            onClick={onOpenCreateDeck}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent text-accent-ink text-xs font-medium shrink-0"
          >
            <Plus className="w-4 h-4" />
            Tạo bộ thẻ
          </button>
        </div>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold">Lộ trình nổi bật</h2>
          <div className="space-y-3.5">{paths.map(renderFeaturedPathCard)}</div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-sm font-semibold">Tất cả bộ từ vựng</h2>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                    selectedCategory === cat
                      ? "bg-accent text-accent-ink"
                      : "bg-surface border border-border text-ink-muted hover:text-ink"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDecks.map(renderDeckCard)}
          </div>
        </section>
      </div>
    );
  }

  // --- Created (User's Own Decks) ---
  if (mode === "created") {
    const myDecks = decks.filter(
      (d) => !d.is_public && (d.user_id === user?.id || d.id.startsWith("local-"))
    );
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
              Bộ thẻ đã tạo
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted mt-1">
              Quản lý các bộ từ vựng cá nhân bạn đã tạo hoặc lưu từ mục Tra từ.
            </p>
          </div>
          <button
            onClick={onOpenCreateDeck}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-accent-ink text-xs font-medium"
          >
            <Plus className="w-4 h-4" />
            Tạo bộ thẻ mới
          </button>
        </div>

        {myDecks.length === 0 ? (
          <div className="rounded-2xl bg-surface border border-dashed border-border p-12 text-center space-y-3">
            <BookOpen className="w-8 h-8 text-ink-muted mx-auto" />
            <div className="text-sm font-medium">Bạn chưa tạo bộ thẻ nào</div>
            <p className="text-xs text-ink-muted max-w-sm mx-auto">
              Tạo bộ thẻ thủ công, dán nhanh danh sách từ hoặc dùng công cụ Tra từ ở thanh bên trái.
            </p>
            <button
              onClick={onOpenCreateDeck}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent text-accent-ink text-xs font-medium"
            >
              <Plus className="w-4 h-4" />
              Tạo bộ thẻ đầu tiên
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {myDecks.map(renderDeckCard)}
          </div>
        )}
      </div>
    );
  }

  // --- Leaderboard / Milestones View ---
  if (mode === "leaderboard") {
    const milestones = [
      { rank: 1, name: profile.display_name, xp: profile.total_xp, streak: profile.current_streak, isYou: true },
      { rank: 2, name: "Mục tiêu Tuần (500 XP)", xp: 500, streak: 7, isYou: false },
      { rank: 3, name: "Mục tiêu Tháng (2.000 XP)", xp: 2000, streak: 30, isYou: false },
    ].sort((a, b) => b.xp - a.xp);

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
            Xếp hạng & Cột mốc XP
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Tích lũy XP qua mỗi phiên Flashcard, Quiz, Nghe chép và Luyện nói.
          </p>
        </div>

        <div className="rounded-2xl bg-surface border border-border divide-y divide-border overflow-hidden">
          {milestones.map((m, idx) => (
            <div
              key={m.name}
              className={`px-5 py-4 flex items-center justify-between gap-4 ${
                m.isYou ? "bg-accent-soft/40" : ""
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div className="w-8 h-8 rounded-full bg-surface-subtle flex items-center justify-center text-xs font-semibold">
                  #{idx + 1}
                </div>
                <div>
                  <div className="text-sm font-semibold flex items-center gap-2">
                    <span>{m.name}</span>
                    {m.isYou && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent text-accent-ink">
                        Bạn
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-ink-muted flex items-center gap-1 mt-0.5">
                    <Flame className="w-3 h-3 text-warm" />
                    {m.streak} ngày liên tiếp
                  </div>
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                <Trophy className="w-4 h-4" />
                {m.xp} XP
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --- HOME VIEW (Exact OpenQuiz Structure, Minimalist Personal Style) ---
  return (
    <div className="space-y-6">
      {/* 1. Top Global Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm kiếm lộ trình, flashcard, từ vựng..."
          className="w-full rounded-xl bg-surface border border-border pl-11 pr-10 py-3 text-sm outline-none focus:border-accent transition-colors placeholder:text-ink-muted"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Live Search Dropdown */}
        {searchResults && (
          <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-surface border border-border shadow-xl p-3 space-y-3 z-30">
            {searchResults.matchedDecks.length === 0 &&
            searchResults.matchedCards.length === 0 ? (
              <div className="text-xs text-ink-muted text-center py-4">
                Không tìm thấy kết quả cho “{searchQuery}”
              </div>
            ) : (
              <>
                {searchResults.matchedDecks.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-medium text-ink-muted px-2">
                      Bộ thẻ
                    </div>
                    {searchResults.matchedDecks.map((d) => (
                      <button
                        key={d.id}
                        onClick={() => {
                          setSearchQuery("");
                          onNavigate({ name: "deck", deckId: d.id });
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-surface-subtle text-sm flex items-center justify-between"
                      >
                        <span className="font-medium">{d.title}</span>
                        <span className="text-xs text-ink-muted">{d.category}</span>
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.matchedCards.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-medium text-ink-muted px-2">
                      Từ vựng
                    </div>
                    {searchResults.matchedCards.map((c) => (
                      <div
                        key={c.id}
                        className="px-3 py-2 rounded-xl hover:bg-surface-subtle flex items-center justify-between gap-3"
                      >
                        <button
                          onClick={() => {
                            setSearchQuery("");
                            onNavigate({ name: "deck", deckId: c.deck_id });
                          }}
                          className="text-left min-w-0 flex-1"
                        >
                          <span className="font-serif text-sm font-medium">
                            {c.term}
                          </span>
                          <span className="text-xs text-ink-muted ml-2">
                            {c.meaning}
                          </span>
                        </button>
                        <button
                          onClick={() => speakText(c.term)}
                          className="p-1.5 rounded-lg text-accent hover:bg-accent-soft"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* 2. Compact Due-Review Alert Bar */}
      <button
        onClick={() =>
          firstDueDeck &&
          onNavigate({
            name: "study",
            deckId: firstDueDeck.id,
            mode: "flashcard",
          })
        }
        className="w-full rounded-xl bg-warm-soft/60 border border-warm/35 px-4 py-3.5 flex items-center justify-between text-left transition-colors hover:border-warm/70"
      >
        <span className="text-sm font-medium text-ink">
          {stats.dueCount > 0
            ? `Có ${stats.dueCount} từ đến hạn hôm nay`
            : "Bạn đã ôn hết các từ đến hạn hôm nay — Ôn thêm ngay"}
        </span>
        <ChevronRight className="w-4 h-4 text-warm shrink-0" />
      </button>

      {/* 3. Section: Lộ trình đang học */}
      <section className="space-y-3.5 pt-1">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-tight">
            Lộ trình đang học
          </h2>
          <button
            onClick={() => onNavigate({ name: "courses" })}
            className="text-xs font-medium text-ink-muted hover:text-ink transition-colors"
          >
            Xem tất cả
          </button>
        </div>

        {paths[0] && renderFeaturedPathCard(paths[0])}
      </section>

      {/* 4. Section: Bộ từ đang học */}
      <section className="space-y-3.5 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-tight">
            Bộ từ đang học
          </h2>
          <button
            onClick={() => onNavigate({ name: "courses" })}
            className="text-xs font-medium text-ink-muted hover:text-ink transition-colors"
          >
            Xem tất cả
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {decks.slice(0, 6).map(renderDeckCard)}
        </div>
      </section>
    </div>
  );
}
