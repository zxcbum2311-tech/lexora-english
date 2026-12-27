"use client";

import React, { useMemo } from "react";
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Flame,
  Target,
  Trophy,
} from "lucide-react";
import { useApp } from "@/lib/store";
import type { StudyMode } from "@/lib/types";

interface ProgressViewProps {
  onOpenAuth: () => void;
}

const MODE_LABELS: Record<StudyMode, string> = {
  flashcard: "Flashcard SRS",
  quiz: "Trắc nghiệm",
  dictation: "Nghe chép",
  speaking: "Luyện nói",
};

export function ProgressView({ onOpenAuth }: ProgressViewProps) {
  const { user, profile, decks, cardsByDeck, progressMap, sessions, updateDailyGoal } =
    useApp();

  const breakdown = useMemo(() => {
    const allCards = Object.values(cardsByDeck).flat();
    let mastered = 0;
    let learning = 0;
    let fresh = 0;
    for (const c of allCards) {
      const st = progressMap[c.id]?.status;
      if (st === "mastered") mastered++;
      else if (st === "review" || st === "learning") learning++;
      else fresh++;
    }
    return { total: allCards.length, mastered, learning, fresh };
  }, [cardsByDeck, progressMap]);

  const last7Days = useMemo(() => {
    const days: Array<{ key: string; label: string; count: number }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("vi-VN", { weekday: "short" });
      days.push({ key, label, count: 0 });
    }
    for (const s of sessions) {
      const key = s.studied_at.slice(0, 10);
      const slot = days.find((d) => d.key === key);
      if (slot) slot.count += s.cards_studied;
    }
    const maxCount = Math.max(profile.daily_goal, ...days.map((d) => d.count), 10);
    return { days, maxCount };
  }, [sessions, profile.daily_goal]);

  const deckNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    decks.forEach((d) => {
      map[d.id] = d.title;
    });
    return map;
  }, [decks]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Tiến độ học tập
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Theo dõi chuỗi ngày học, từ vựng đã thuộc và lịch sử luyện tập.
          </p>
        </div>

        {user ? (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-accent-soft text-accent text-xs font-medium self-start">
            <Cloud className="w-4 h-4" />
            <span>Đang đồng bộ: {user.email}</span>
          </div>
        ) : (
          <button
            onClick={onOpenAuth}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-accent-ink text-xs font-medium self-start"
          >
            <CloudOff className="w-4 h-4" />
            Đăng nhập để lưu tiến độ trên đám mây
          </button>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-surface border border-border p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <Flame className="w-4 h-4 text-warm" />
            Chuỗi hiện tại
          </div>
          <div className="text-2xl font-semibold">{profile.current_streak} ngày</div>
          <div className="text-xs text-ink-muted">
            Kỷ lục: {profile.longest_streak} ngày
          </div>
        </div>

        <div className="rounded-2xl bg-surface border border-border p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <Trophy className="w-4 h-4 text-accent" />
            Tổng điểm XP
          </div>
          <div className="text-2xl font-semibold">{profile.total_xp}</div>
          <div className="text-xs text-ink-muted">
            {sessions.length} phiên học đã ghi nhận
          </div>
        </div>

        <div className="rounded-2xl bg-surface border border-border p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <CheckCircle2 className="w-4 h-4 text-accent" />
            Đã thành thạo
          </div>
          <div className="text-2xl font-semibold">{breakdown.mastered}</div>
          <div className="text-xs text-ink-muted">
            Đang học: {breakdown.learning} · Mới: {breakdown.fresh}
          </div>
        </div>

        <div className="rounded-2xl bg-surface border border-border p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <Target className="w-4 h-4 text-ink-muted" />
            Mục tiêu mỗi ngày
          </div>
          <div className="flex items-center gap-2">
            {[10, 20, 30, 50].map((goal) => (
              <button
                key={goal}
                onClick={() => void updateDailyGoal(goal)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                  profile.daily_goal === goal
                    ? "bg-accent text-accent-ink"
                    : "bg-surface-subtle text-ink-muted hover:text-ink"
                }`}
              >
                {goal}
              </button>
            ))}
          </div>
          <div className="text-xs text-ink-muted">lượt ôn / ngày</div>
        </div>
      </div>

      {/* 7-day Activity Bar Chart */}
      <section className="rounded-2xl bg-surface border border-border p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Hoạt động 7 ngày gần đây</h2>
          <span className="text-xs text-ink-muted">Số thẻ đã luyện</span>
        </div>

        <div className="grid grid-cols-7 gap-3 items-end h-40 pt-4">
          {last7Days.days.map((d) => {
            const heightPct = Math.max(
              6,
              Math.round((d.count / last7Days.maxCount) * 100)
            );
            return (
              <div key={d.key} className="flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-[11px] font-medium text-ink-muted">
                  {d.count > 0 ? d.count : ""}
                </span>
                <div className="w-full max-w-[36px] flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-300 ${
                      d.count > 0 ? "bg-accent" : "bg-surface-subtle"
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-xs text-ink-muted">{d.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Study Sessions */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Lịch sử luyện tập gần đây</h2>
        <div className="rounded-2xl bg-surface border border-border divide-y divide-border overflow-hidden">
          {sessions.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink-muted">
              Chưa có phiên học nào. Hãy chọn một bộ từ để bắt đầu buổi học đầu tiên!
            </div>
          ) : (
            sessions.slice(0, 12).map((s) => {
              const acc =
                s.cards_studied > 0
                  ? Math.round((s.correct_count / s.cards_studied) * 100)
                  : 0;
              return (
                <div
                  key={s.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">
                      {s.deck_id && deckNameMap[s.deck_id]
                        ? deckNameMap[s.deck_id]
                        : "Phiên luyện tập"}
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      {MODE_LABELS[s.mode]} · {s.cards_studied} thẻ · Chính xác {acc}%
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-semibold text-accent">
                      +{s.xp_earned} XP
                    </div>
                    <div className="text-[11px] text-ink-muted mt-0.5">
                      {new Date(s.studied_at).toLocaleDateString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
