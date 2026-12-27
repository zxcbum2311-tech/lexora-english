"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { AuthModal } from "@/components/AuthModal";
import { CreateDeckModal } from "@/components/CreateDeckModal";
import { DictionaryModal } from "@/components/DictionaryModal";
import { DashboardView } from "@/components/DashboardView";
import { DeckDetailView } from "@/components/DeckDetailView";
import { FlashcardSession } from "@/components/FlashcardSession";
import { QuizSession } from "@/components/QuizSession";
import { DictationSession } from "@/components/DictationSession";
import { SpeakingSession } from "@/components/SpeakingSession";
import { ProgressView } from "@/components/ProgressView";
import { useApp } from "@/lib/store";
import type { AppView } from "@/lib/types";

export default function HomePage() {
  const { decks, cardsByDeck } = useApp();
  const [view, setView] = useState<AppView>({ name: "home" });
  const [authOpen, setAuthOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [dictOpen, setDictOpen] = useState(false);

  const renderContent = () => {
    if (
      view.name === "home" ||
      view.name === "courses" ||
      view.name === "path" ||
      view.name === "created" ||
      view.name === "decks" ||
      view.name === "leaderboard"
    ) {
      return (
        <DashboardView
          mode={view.name}
          pathId={view.name === "path" ? view.pathId : undefined}
          onNavigate={setView}
          onOpenCreateDeck={() => setCreateOpen(true)}
          onOpenAuth={() => setAuthOpen(true)}
        />
      );
    }

    if (view.name === "deck") {
      return <DeckDetailView deckId={view.deckId} onNavigate={setView} />;
    }

    if (view.name === "study") {
      const deck = decks.find((d) => d.id === view.deckId);
      const cards = cardsByDeck[view.deckId] ?? [];
      const deckTitle = deck?.title ?? "Bộ từ vựng";
      const onExit = () => setView({ name: "deck", deckId: view.deckId });

      if (view.mode === "flashcard") {
        return (
          <FlashcardSession
            deckId={view.deckId}
            deckTitle={deckTitle}
            cards={cards}
            onExit={onExit}
          />
        );
      }
      if (view.mode === "quiz") {
        return (
          <QuizSession
            deckId={view.deckId}
            deckTitle={deckTitle}
            cards={cards}
            onExit={onExit}
          />
        );
      }
      if (view.mode === "dictation") {
        return (
          <DictationSession
            deckId={view.deckId}
            deckTitle={deckTitle}
            cards={cards}
            onExit={onExit}
          />
        );
      }
      return (
        <SpeakingSession
          deckId={view.deckId}
          deckTitle={deckTitle}
          cards={cards}
          onExit={onExit}
        />
      );
    }

    return <ProgressView onOpenAuth={() => setAuthOpen(true)} />;
  };

  return (
    <>
      <AppShell
        view={view}
        onNavigate={setView}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenCreateDeck={() => setCreateOpen(true)}
        onOpenDictionary={() => setDictOpen(true)}
      >
        {renderContent()}
      </AppShell>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <CreateDeckModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(deckId) => setView({ name: "deck", deckId })}
      />
      <DictionaryModal open={dictOpen} onClose={() => setDictOpen(false)} />
    </>
  );
}
