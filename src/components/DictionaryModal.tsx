"use client";

import React, { useState } from "react";
import { Check, Plus, Search, Volume2, X } from "lucide-react";
import { speakText } from "@/lib/speech";
import { useApp } from "@/lib/store";

interface DictionaryModalProps {
  open: boolean;
  onClose: () => void;
}

interface DictResult {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  definition: string;
  example: string;
}

export function DictionaryModal({ open, onClose }: DictionaryModalProps) {
  const { decks, addCardsToDeck, createDeck, user } = useApp();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<DictResult | null>(null);
  const [customMeaning, setCustomMeaning] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  if (!open) return null;

  const userDecks = decks.filter(
    (d) => !d.is_public && (d.user_id === user?.id || d.id.startsWith("local-"))
  );

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const word = query.trim();
    if (!word) return;
    setSearching(true);
    setError(null);
    setResult(null);
    setSaved(false);

    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`
      );
      if (!res.ok) {
        setError(`Không tìm thấy từ "${word}". Hãy kiểm tra lại chính tả.`);
        return;
      }
      const data = await res.json();
      const entry = data?.[0];
      const meaning = entry?.meanings?.[0];
      const def = meaning?.definitions?.[0];
      const phonetic =
        entry?.phonetic ||
        entry?.phonetics?.find((p: { text?: string }) => p.text)?.text ||
        "";

      setResult({
        word: entry?.word ?? word,
        phonetic,
        partOfSpeech: meaning?.partOfSpeech ?? "",
        definition: def?.definition ?? "",
        example: def?.example ?? "",
      });
      setCustomMeaning(def?.definition ?? "");
    } catch {
      setError("Không thể kết nối từ điển lúc này. Vui lòng thử lại.");
    } finally {
      setSearching(false);
    }
  };

  const handleSaveCard = async () => {
    if (!result) return;
    const cardPayload = {
      term: result.word,
      phonetic: result.phonetic,
      part_of_speech: result.partOfSpeech,
      meaning: customMeaning.trim() || result.definition,
      example: result.example,
    };

    if (userDecks.length > 0) {
      await addCardsToDeck(userDecks[0].id, [cardPayload]);
    } else {
      await createDeck({
        title: "Từ vựng đã tra",
        description: "Các từ bạn đã lưu trực tiếp từ công cụ Tra từ.",
        category: "Custom",
        level: "B1",
        cards: [cardPayload],
      });
    }
    setSaved(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-surface border border-border p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Tra từ điển Anh – Việt</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Tra phiên âm IPA, nghe phát âm và lưu nhanh thành Flashcard
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleLookup} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập từ tiếng Anh (vd: resilient, mitigate...)"
              autoFocus
              className="w-full rounded-xl border border-border bg-canvas pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-accent"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !query.trim()}
            className="px-4 py-2.5 rounded-xl bg-accent text-accent-ink text-sm font-medium hover:opacity-90 disabled:opacity-50 shrink-0"
          >
            {searching ? "Đang tra..." : "Tra từ"}
          </button>
        </form>

        {error && (
          <div className="rounded-xl bg-warm-soft text-warm px-4 py-3 text-xs">
            {error}
          </div>
        )}

        {result && (
          <div className="rounded-2xl bg-canvas border border-border p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-serif text-2xl font-medium">
                    {result.word}
                  </span>
                  {result.partOfSpeech && (
                    <span className="text-xs italic text-ink-muted">
                      {result.partOfSpeech}
                    </span>
                  )}
                </div>
                {result.phonetic && (
                  <div className="text-xs text-accent mt-0.5">
                    {result.phonetic}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => speakText(result.word)}
                className="p-2 rounded-xl bg-accent-soft text-accent"
                aria-label="Nghe phát âm"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs text-ink-muted">Nghĩa (bạn có thể sửa sang tiếng Việt trước khi lưu)</div>
              <input
                type="text"
                value={customMeaning}
                onChange={(e) => setCustomMeaning(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>

            {result.example && (
              <p className="text-xs text-ink-muted italic leading-relaxed">
                “{result.example}”
              </p>
            )}

            <button
              type="button"
              onClick={() => void handleSaveCard()}
              disabled={saved}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-accent text-accent-ink text-sm font-medium hover:opacity-90 disabled:opacity-70"
            >
              {saved ? (
                <>
                  <Check className="w-4 h-4" />
                  Đã lưu vào bộ thẻ “{userDecks[0]?.title ?? "Từ vựng đã tra"}”
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Lưu vào bộ thẻ cá nhân
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
