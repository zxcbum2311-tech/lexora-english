"use client";

import React, { useState } from "react";
import { Plus, Sparkles, Trash2, X } from "lucide-react";
import { useApp } from "@/lib/store";

interface CreateDeckModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (deckId: string) => void;
}

interface DraftCard {
  term: string;
  phonetic: string;
  meaning: string;
  example: string;
}

const CATEGORIES = ["Custom", "Communication", "IELTS", "Business", "Phrasal Verbs"];
const LEVELS = ["A1", "A2", "B1", "B2", "C1"];

export function CreateDeckModal({
  open,
  onClose,
  onCreated,
}: CreateDeckModalProps) {
  const { createDeck } = useApp();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Custom");
  const [level, setLevel] = useState("B1");
  const [tab, setTab] = useState<"manual" | "bulk">("manual");
  const [bulkText, setBulkText] = useState("");
  const [cards, setCards] = useState<DraftCard[]>([
    { term: "", phonetic: "", meaning: "", example: "" },
    { term: "", phonetic: "", meaning: "", example: "" },
  ]);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const parseBulk = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed: DraftCard[] = [];
    for (const line of lines) {
      const parts = line.split(/\s*(?:\|| - | — |;|\t)\s*/);
      if (parts.length >= 2) {
        parsed.push({
          term: parts[0] ?? "",
          meaning: parts[1] ?? "",
          example: parts[2] ?? "",
          phonetic: "",
        });
      }
    }
    if (parsed.length > 0) {
      setCards((prev) => [
        ...prev.filter((c) => c.term.trim() || c.meaning.trim()),
        ...parsed,
      ]);
      setBulkText("");
      setTab("manual");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const validCards = cards.filter(
        (c) => c.term.trim().length > 0 && c.meaning.trim().length > 0
      );
      const created = await createDeck({
        title,
        description,
        category,
        level,
        cards: validCards,
      });
      if (created) {
        setTitle("");
        setDescription("");
        setCards([{ term: "", phonetic: "", meaning: "", example: "" }]);
        onCreated(created.id);
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-surface border border-border p-6 my-8 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Tạo bộ từ vựng mới</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Nhập từng thẻ hoặc dán nhanh danh sách từ để tạo flashcard tự động
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-ink-muted">
                Tên bộ từ *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: IELTS Speaking Part 2 — Travel"
                className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-ink-muted">
                Mô tả ngắn
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ghi chú mục tiêu của bộ từ này"
                className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink-muted">Chủ đề</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm outline-none focus:border-accent"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink-muted">Trình độ</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm outline-none focus:border-accent"
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Card Input Mode Switch */}
          <div className="pt-2 border-t border-border">
            <div className="flex items-center justify-between mb-3">
              <div className="inline-flex rounded-xl bg-surface-subtle p-1">
                <button
                  type="button"
                  onClick={() => setTab("manual")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    tab === "manual"
                      ? "bg-surface text-ink shadow-sm"
                      : "text-ink-muted"
                  }`}
                >
                  Nhập từng thẻ ({cards.filter((c) => c.term.trim()).length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab("bulk")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    tab === "bulk"
                      ? "bg-surface text-ink shadow-sm"
                      : "text-ink-muted"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-accent" />
                  Dán nhanh danh sách
                </button>
              </div>
            </div>

            {tab === "bulk" ? (
              <div className="space-y-3">
                <p className="text-xs text-ink-muted">
                  Mỗi dòng một từ theo định dạng:{" "}
                  <code className="px-1.5 py-0.5 rounded bg-surface-subtle">
                    từ tiếng Anh - nghĩa tiếng Việt - câu ví dụ (tùy chọn)
                  </code>
                </p>
                <textarea
                  rows={6}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={
                    "resilient - kiên cường, bền bỉ - She remained resilient through every challenge.\nclarify - làm rõ - Could you clarify what you meant by that?"
                  }
                  className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm outline-none focus:border-accent font-mono"
                />
                <button
                  type="button"
                  onClick={parseBulk}
                  className="px-4 py-2 rounded-xl bg-accent-soft text-accent text-xs font-medium hover:opacity-90"
                >
                  Chuyển thành thẻ
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {cards.map((card, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-border bg-canvas space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-ink-muted font-medium">
                        Thẻ #{idx + 1}
                      </span>
                      {cards.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCards((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-ink-muted hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={card.term}
                        onChange={(e) =>
                          setCards((prev) =>
                            prev.map((c, i) =>
                              i === idx ? { ...c, term: e.target.value } : c
                            )
                          )
                        }
                        placeholder="Từ / cụm từ tiếng Anh"
                        className="rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
                      />
                      <input
                        type="text"
                        value={card.meaning}
                        onChange={(e) =>
                          setCards((prev) =>
                            prev.map((c, i) =>
                              i === idx ? { ...c, meaning: e.target.value } : c
                            )
                          )
                        }
                        placeholder="Nghĩa tiếng Việt"
                        className="rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
                      />
                      <input
                        type="text"
                        value={card.phonetic}
                        onChange={(e) =>
                          setCards((prev) =>
                            prev.map((c, i) =>
                              i === idx ? { ...c, phonetic: e.target.value } : c
                            )
                          )
                        }
                        placeholder="Phiên âm IPA (tùy chọn)"
                        className="rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
                      />
                      <input
                        type="text"
                        value={card.example}
                        onChange={(e) =>
                          setCards((prev) =>
                            prev.map((c, i) =>
                              i === idx ? { ...c, example: e.target.value } : c
                            )
                          )
                        }
                        placeholder="Câu ví dụ tiếng Anh (tùy chọn)"
                        className="rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    setCards((prev) => [
                      ...prev,
                      { term: "", phonetic: "", meaning: "", example: "" },
                    ])
                  }
                  className="w-full py-2.5 rounded-xl border border-dashed border-border text-xs font-medium text-ink-muted hover:text-ink hover:border-accent transition-colors flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm thẻ khác
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-surface-subtle"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="px-5 py-2.5 rounded-xl bg-accent text-accent-ink text-sm font-medium hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Đang lưu..." : "Lưu bộ từ"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
