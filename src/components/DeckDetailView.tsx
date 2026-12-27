"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Headphones,
  HelpCircle,
  Layers,
  Mic,
  Plus,
  Trash2,
  Volume2,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { speakText } from "@/lib/speech";
import type { AppView, StudyMode } from "@/lib/types";

interface DeckDetailViewProps {
  deckId: string;
  onNavigate: (view: AppView) => void;
}

export function DeckDetailView({ deckId, onNavigate }: DeckDetailViewProps) {
  const {
    user,
    decks,
    cardsByDeck,
    progressMap,
    addCardsToDeck,
    deleteCard,
    deleteDeck,
  } = useApp();

  const deck = decks.find((d) => d.id === deckId);
  const cards = cardsByDeck[deckId] ?? [];

  const [showAddForm, setShowAddForm] = useState(false);
  const [term, setTerm] = useState("");
  const [phonetic, setPhonetic] = useState("");
  const [meaning, setMeaning] = useState("");
  const [example, setExample] = useState("");
  const [saving, setSaving] = useState(false);

  if (!deck) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => onNavigate({ name: "decks" })}
          className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại danh sách
        </button>
        <div className="rounded-2xl bg-surface border border-border p-8 text-center text-sm text-ink-muted">
          Không tìm thấy bộ từ này.
        </div>
      </div>
    );
  }

  const isOwner =
    !deck.is_public &&
    (deck.user_id === user?.id || deck.id.startsWith("local-"));

  const studyModes: Array<{
    mode: StudyMode;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      mode: "flashcard",
      title: "Flashcard SRS",
      desc: "Lật thẻ ghi nhớ sâu theo chu kỳ lặp lại ngắt quãng",
      icon: Layers,
    },
    {
      mode: "quiz",
      title: "Trắc nghiệm nhanh",
      desc: "Kiểm tra phản xạ nghĩa và từ vựng hai chiều",
      icon: HelpCircle,
    },
    {
      mode: "dictation",
      title: "Nghe chép chính tả",
      desc: "Nghe phát âm chuẩn và gõ lại đúng chính tả",
      icon: Headphones,
    },
    {
      mode: "speaking",
      title: "Luyện nói & Phát âm",
      desc: "Đọc to từ và câu ví dụ để chấm độ chính xác",
      icon: Mic,
    },
  ];

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim() || !meaning.trim()) return;
    setSaving(true);
    try {
      await addCardsToDeck(deck.id, [
        { term, phonetic, meaning, example },
      ]);
      setTerm("");
      setPhonetic("");
      setMeaning("");
      setExample("");
      setShowAddForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDeck = async () => {
    if (!window.confirm(`Xóa bộ từ "${deck.title}"?`)) return;
    await deleteDeck(deck.id);
    onNavigate({ name: "decks" });
  };

  const statusBadge = (cardId: string) => {
    const status = progressMap[cardId]?.status ?? "new";
    if (status === "mastered") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-accent bg-accent-soft px-2 py-0.5 rounded-full">
          <CheckCircle2 className="w-3 h-3" />
          Thành thạo
        </span>
      );
    }
    if (status === "review" || status === "learning") {
      return (
        <span className="text-[11px] font-medium text-warm bg-warm-soft px-2 py-0.5 rounded-full">
          Đang học
        </span>
      );
    }
    return (
      <span className="text-[11px] font-medium text-ink-muted bg-surface-subtle px-2 py-0.5 rounded-full">
        Mới
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* Top breadcrumb */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => onNavigate({ name: "decks" })}
          className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Thư viện bộ từ
        </button>

        {isOwner && (
          <button
            onClick={handleDeleteDeck}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-red-500 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Xóa bộ từ
          </button>
        )}
      </div>

      {/* Deck Hero */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-subtle text-ink-muted">
            {deck.category}
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent-soft text-accent">
            Trình độ {deck.level}
          </span>
          <span className="text-xs text-ink-muted">{cards.length} từ</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
          {deck.title}
        </h1>
        {deck.description && (
          <p className="text-sm text-ink-muted max-w-2xl leading-relaxed">
            {deck.description}
          </p>
        )}
      </div>

      {/* 4 Study Mode Launchers */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {studyModes.map((item) => {
          const Icon = item.icon;
          const disabled = cards.length === 0;
          return (
            <button
              key={item.mode}
              disabled={disabled}
              onClick={() =>
                onNavigate({ name: "study", deckId: deck.id, mode: item.mode })
              }
              className="group text-left rounded-2xl bg-surface border border-border p-4 transition-colors hover:border-accent disabled:opacity-50 disabled:cursor-not-allowed space-y-2.5"
            >
              <div className="w-9 h-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold group-hover:text-accent transition-colors">
                  {item.title}
                </div>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Vocabulary List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">
            Danh sách từ vựng ({cards.length})
          </h2>
          {isOwner && (
            <button
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent-soft text-accent text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm thẻ
            </button>
          )}
        </div>

        {showAddForm && isOwner && (
          <form
            onSubmit={handleAddCard}
            className="rounded-2xl bg-surface border border-border p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Từ / cụm từ tiếng Anh *"
                className="rounded-xl border border-border bg-canvas px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <input
                type="text"
                required
                value={meaning}
                onChange={(e) => setMeaning(e.target.value)}
                placeholder="Nghĩa tiếng Việt *"
                className="rounded-xl border border-border bg-canvas px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <input
                type="text"
                value={phonetic}
                onChange={(e) => setPhonetic(e.target.value)}
                placeholder="Phiên âm IPA (tùy chọn)"
                className="rounded-xl border border-border bg-canvas px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <input
                type="text"
                value={example}
                onChange={(e) => setExample(e.target.value)}
                placeholder="Câu ví dụ tiếng Anh (tùy chọn)"
                className="rounded-xl border border-border bg-canvas px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3.5 py-2 rounded-xl border border-border text-xs font-medium"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-accent text-accent-ink text-xs font-medium"
              >
                {saving ? "Đang lưu..." : "Lưu thẻ"}
              </button>
            </div>
          </form>
        )}

        <div className="rounded-2xl bg-surface border border-border divide-y divide-border overflow-hidden">
          {cards.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink-muted">
              Bộ từ này chưa có thẻ nào.
            </div>
          ) : (
            cards.map((card) => (
              <div
                key={card.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-serif text-lg font-medium">
                      {card.term}
                    </span>
                    {card.phonetic && (
                      <span className="text-xs text-ink-muted">
                        {card.phonetic}
                      </span>
                    )}
                    {card.part_of_speech && (
                      <span className="text-xs italic text-ink-muted">
                        {card.part_of_speech}
                      </span>
                    )}
                    {statusBadge(card.id)}
                  </div>
                  <div className="text-sm text-ink">{card.meaning}</div>
                  {card.example && (
                    <div className="text-xs text-ink-muted leading-relaxed pt-0.5">
                      <span>“{card.example}”</span>
                      {card.example_translation && (
                        <span className="block mt-0.5 opacity-80">
                          {card.example_translation}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => speakText(card.term)}
                    aria-label={`Nghe phát âm ${card.term}`}
                    className="p-2 rounded-xl text-ink-muted hover:text-accent hover:bg-accent-soft transition-colors"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  {isOwner && (
                    <button
                      onClick={() => void deleteCard(deck.id, card.id)}
                      aria-label="Xóa thẻ"
                      className="p-2 rounded-xl text-ink-muted hover:text-red-500 hover:bg-red-500/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
