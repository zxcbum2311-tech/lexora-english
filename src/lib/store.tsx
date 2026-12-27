"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import type {
  Card,
  CardProgress,
  Deck,
  Profile,
  StudyMode,
  StudySession,
} from "./types";
import { calculateNextReview, type ReviewRating } from "./srs";

const LOCAL_PROGRESS_KEY = "lexora_guest_progress_v1";
const LOCAL_SESSIONS_KEY = "lexora_guest_sessions_v1";
const LOCAL_PROFILE_KEY = "lexora_guest_profile_v1";
const LOCAL_DECKS_KEY = "lexora_guest_decks_v1";
const LOCAL_CARDS_KEY = "lexora_guest_cards_v1";

const DEFAULT_GUEST_PROFILE: Profile = {
  id: "guest",
  display_name: "Người học",
  daily_goal: 20,
  current_streak: 0,
  longest_streak: 0,
  total_xp: 0,
  last_study_date: null,
};

interface CreateDeckInput {
  title: string;
  description: string;
  category: string;
  level: string;
  cards: Array<{
    term: string;
    phonetic?: string;
    part_of_speech?: string;
    meaning: string;
    example?: string;
    example_translation?: string;
  }>;
}

interface AppContextValue {
  user: User | null;
  loading: boolean;
  syncStatus: "cloud" | "local" | "syncing";
  profile: Profile;
  decks: Deck[];
  cardsByDeck: Record<string, Card[]>;
  progressMap: Record<string, CardProgress>;
  sessions: StudySession[];
  theme: "light" | "dark";
  toggleTheme: () => void;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ error: string | null; needsConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  refreshData: () => Promise<void>;
  createDeck: (input: CreateDeckInput) => Promise<Deck | null>;
  deleteDeck: (deckId: string) => Promise<void>;
  addCardsToDeck: (
    deckId: string,
    cards: CreateDeckInput["cards"]
  ) => Promise<void>;
  deleteCard: (deckId: string, cardId: string) => Promise<void>;
  recordCardReview: (
    card: Card,
    rating: ReviewRating
  ) => Promise<void>;
  recordStudySession: (payload: {
    deckId: string | null;
    mode: StudyMode;
    cardsStudied: number;
    correctCount: number;
    xpEarned: number;
    durationSeconds: number;
  }) => Promise<void>;
  updateDailyGoal: (goal: number) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function daysBetween(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T00:00:00Z`).getTime();
  const b = new Date(`${dateB}T00:00:00Z`).getTime();
  return Math.round((b - a) / (24 * 60 * 60 * 1000));
}

function safeParse<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<"cloud" | "local" | "syncing">(
    "local"
  );
  const [profile, setProfile] = useState<Profile>(DEFAULT_GUEST_PROFILE);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [cardsByDeck, setCardsByDeck] = useState<Record<string, Card[]>>({});
  const [progressMap, setProgressMap] = useState<Record<string, CardProgress>>(
    {}
  );
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem("lexora-theme", next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const loadAllData = useCallback(async (activeUser: User | null) => {
    setSyncStatus("syncing");
    try {
      let fetchedDecks: Deck[] = [];
      let fetchedCards: Card[] = [];

      if (supabase) {
        const { data: decksData } = await supabase
          .from("lexora_decks")
          .select("*")
          .order("is_public", { ascending: false })
          .order("created_at", { ascending: false });

        if (decksData) {
          fetchedDecks = decksData as Deck[];
        }

        const { data: cardsData } = await supabase
          .from("lexora_cards")
          .select("*")
          .order("created_at", { ascending: true });

        if (cardsData) {
          fetchedCards = cardsData as Card[];
        }
      }

      if (activeUser && supabase) {
        // Ensure profile exists
        const { data: existingProfile } = await supabase
          .from("lexora_profiles")
          .select("*")
          .eq("id", activeUser.id)
          .maybeSingle();

        if (existingProfile) {
          setProfile(existingProfile as Profile);
        } else {
          const displayName =
            (activeUser.user_metadata?.display_name as string | undefined) ??
            activeUser.email?.split("@")[0] ??
            "Learner";
          const newProfile: Profile = {
            id: activeUser.id,
            display_name: displayName,
            daily_goal: 20,
            current_streak: 0,
            longest_streak: 0,
            total_xp: 0,
            last_study_date: null,
          };
          await supabase.from("lexora_profiles").upsert(newProfile);
          setProfile(newProfile);
        }

        const [{ data: progData }, { data: sessData }] = await Promise.all([
          supabase
            .from("lexora_card_progress")
            .select("*")
            .eq("user_id", activeUser.id),
          supabase
            .from("lexora_study_sessions")
            .select("*")
            .eq("user_id", activeUser.id)
            .order("studied_at", { ascending: false })
            .limit(60),
        ]);

        const nextProgress: Record<string, CardProgress> = {};
        for (const row of (progData ?? []) as CardProgress[]) {
          nextProgress[row.card_id] = row;
        }
        setProgressMap(nextProgress);
        setSessions((sessData ?? []) as StudySession[]);
        setSyncStatus("cloud");
      } else {
        // Guest mode: merge Supabase public decks with locally created guest decks
        const localDecks = safeParse<Deck[]>(LOCAL_DECKS_KEY, []);
        const localCards = safeParse<Card[]>(LOCAL_CARDS_KEY, []);
        fetchedDecks = [...localDecks, ...fetchedDecks];
        fetchedCards = [...fetchedCards, ...localCards];

        setProfile(safeParse<Profile>(LOCAL_PROFILE_KEY, DEFAULT_GUEST_PROFILE));
        setProgressMap(
          safeParse<Record<string, CardProgress>>(LOCAL_PROGRESS_KEY, {})
        );
        setSessions(safeParse<StudySession[]>(LOCAL_SESSIONS_KEY, []));
        setSyncStatus("local");
      }

      const grouped: Record<string, Card[]> = {};
      for (const card of fetchedCards) {
        if (!grouped[card.deck_id]) grouped[card.deck_id] = [];
        grouped[card.deck_id].push(card);
      }

      setDecks(fetchedDecks);
      setCardsByDeck(grouped);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      void loadAllData(null);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const u = data.session?.user ?? null;
      setUser(u);
      void loadAllData(u);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      void loadAllData(u);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadAllData]);

  const refreshData = useCallback(async () => {
    await loadAllData(user);
  }, [loadAllData, user]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: "Supabase chưa được cấu hình." };
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error: error ? error.message : null };
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string) => {
      if (!supabase) return { error: "Supabase chưa được cấu hình." };
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: displayName || email.split("@")[0] },
        },
      });
      if (error) return { error: error.message };
      const needsConfirmation = !data.session;
      return { error: null, needsConfirmation };
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, []);

  const createDeck = useCallback(
    async (input: CreateDeckInput): Promise<Deck | null> => {
      if (user && supabase) {
        const { data: deckRow, error } = await supabase
          .from("lexora_decks")
          .insert({
            user_id: user.id,
            title: input.title.trim(),
            description: input.description.trim(),
            category: input.category,
            level: input.level,
            is_public: false,
          })
          .select("*")
          .single();

        if (error || !deckRow) return null;
        const createdDeck = deckRow as Deck;

        if (input.cards.length > 0) {
          const rows = input.cards.map((c) => ({
            deck_id: createdDeck.id,
            term: c.term.trim(),
            phonetic: c.phonetic?.trim() ?? "",
            part_of_speech: c.part_of_speech?.trim() ?? "",
            meaning: c.meaning.trim(),
            example: c.example?.trim() ?? "",
            example_translation: c.example_translation?.trim() ?? "",
          }));
          const { data: insertedCards } = await supabase
            .from("lexora_cards")
            .insert(rows)
            .select("*");

          setCardsByDeck((prev) => ({
            ...prev,
            [createdDeck.id]: (insertedCards ?? []) as Card[],
          }));
        } else {
          setCardsByDeck((prev) => ({ ...prev, [createdDeck.id]: [] }));
        }

        setDecks((prev) => [createdDeck, ...prev]);
        return createdDeck;
      }

      // Guest local deck
      const deckId = `local-deck-${crypto.randomUUID()}`;
      const createdDeck: Deck = {
        id: deckId,
        user_id: "guest",
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        level: input.level,
        is_public: false,
        created_at: new Date().toISOString(),
      };
      const createdCards: Card[] = input.cards.map((c) => ({
        id: `local-card-${crypto.randomUUID()}`,
        deck_id: deckId,
        term: c.term.trim(),
        phonetic: c.phonetic?.trim() ?? "",
        part_of_speech: c.part_of_speech?.trim() ?? "",
        meaning: c.meaning.trim(),
        example: c.example?.trim() ?? "",
        example_translation: c.example_translation?.trim() ?? "",
        created_at: new Date().toISOString(),
      }));

      const nextLocalDecks = [
        createdDeck,
        ...safeParse<Deck[]>(LOCAL_DECKS_KEY, []),
      ];
      const nextLocalCards = [
        ...safeParse<Card[]>(LOCAL_CARDS_KEY, []),
        ...createdCards,
      ];
      localStorage.setItem(LOCAL_DECKS_KEY, JSON.stringify(nextLocalDecks));
      localStorage.setItem(LOCAL_CARDS_KEY, JSON.stringify(nextLocalCards));

      setDecks((prev) => [createdDeck, ...prev]);
      setCardsByDeck((prev) => ({ ...prev, [deckId]: createdCards }));
      return createdDeck;
    },
    [user]
  );

  const deleteDeck = useCallback(
    async (deckId: string) => {
      if (user && supabase && !deckId.startsWith("local-")) {
        await supabase.from("lexora_decks").delete().eq("id", deckId);
      } else {
        const nextDecks = safeParse<Deck[]>(LOCAL_DECKS_KEY, []).filter(
          (d) => d.id !== deckId
        );
        const nextCards = safeParse<Card[]>(LOCAL_CARDS_KEY, []).filter(
          (c) => c.deck_id !== deckId
        );
        localStorage.setItem(LOCAL_DECKS_KEY, JSON.stringify(nextDecks));
        localStorage.setItem(LOCAL_CARDS_KEY, JSON.stringify(nextCards));
      }
      setDecks((prev) => prev.filter((d) => d.id !== deckId));
      setCardsByDeck((prev) => {
        const copy = { ...prev };
        delete copy[deckId];
        return copy;
      });
    },
    [user]
  );

  const addCardsToDeck = useCallback(
    async (deckId: string, cards: CreateDeckInput["cards"]) => {
      if (cards.length === 0) return;
      if (user && supabase && !deckId.startsWith("local-")) {
        const rows = cards.map((c) => ({
          deck_id: deckId,
          term: c.term.trim(),
          phonetic: c.phonetic?.trim() ?? "",
          part_of_speech: c.part_of_speech?.trim() ?? "",
          meaning: c.meaning.trim(),
          example: c.example?.trim() ?? "",
          example_translation: c.example_translation?.trim() ?? "",
        }));
        const { data } = await supabase
          .from("lexora_cards")
          .insert(rows)
          .select("*");
        if (data) {
          setCardsByDeck((prev) => ({
            ...prev,
            [deckId]: [...(prev[deckId] ?? []), ...(data as Card[])],
          }));
        }
        return;
      }

      const newCards: Card[] = cards.map((c) => ({
        id: `local-card-${crypto.randomUUID()}`,
        deck_id: deckId,
        term: c.term.trim(),
        phonetic: c.phonetic?.trim() ?? "",
        part_of_speech: c.part_of_speech?.trim() ?? "",
        meaning: c.meaning.trim(),
        example: c.example?.trim() ?? "",
        example_translation: c.example_translation?.trim() ?? "",
        created_at: new Date().toISOString(),
      }));
      const allLocal = [...safeParse<Card[]>(LOCAL_CARDS_KEY, []), ...newCards];
      localStorage.setItem(LOCAL_CARDS_KEY, JSON.stringify(allLocal));
      setCardsByDeck((prev) => ({
        ...prev,
        [deckId]: [...(prev[deckId] ?? []), ...newCards],
      }));
    },
    [user]
  );

  const deleteCard = useCallback(
    async (deckId: string, cardId: string) => {
      if (user && supabase && !cardId.startsWith("local-")) {
        await supabase.from("lexora_cards").delete().eq("id", cardId);
      } else {
        const nextCards = safeParse<Card[]>(LOCAL_CARDS_KEY, []).filter(
          (c) => c.id !== cardId
        );
        localStorage.setItem(LOCAL_CARDS_KEY, JSON.stringify(nextCards));
      }
      setCardsByDeck((prev) => ({
        ...prev,
        [deckId]: (prev[deckId] ?? []).filter((c) => c.id !== cardId),
      }));
    },
    [user]
  );

  const recordCardReview = useCallback(
    async (card: Card, rating: ReviewRating) => {
      const current = progressMap[card.id];
      const next = calculateNextReview(current, rating);
      const updated: CardProgress = {
        card_id: card.id,
        deck_id: card.deck_id,
        ease_factor: next.ease_factor,
        interval_days: next.interval_days,
        repetitions: next.repetitions,
        status: next.status,
        next_review_at: next.next_review_at,
        last_reviewed_at: new Date().toISOString(),
      };

      setProgressMap((prev) => {
        const merged = { ...prev, [card.id]: updated };
        if (!user) {
          localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(merged));
        }
        return merged;
      });

      if (user && supabase && !card.id.startsWith("local-")) {
        await supabase.from("lexora_card_progress").upsert(
          {
            user_id: user.id,
            card_id: card.id,
            deck_id: card.deck_id,
            ease_factor: updated.ease_factor,
            interval_days: updated.interval_days,
            repetitions: updated.repetitions,
            status: updated.status,
            next_review_at: updated.next_review_at,
            last_reviewed_at: updated.last_reviewed_at,
          },
          { onConflict: "user_id,card_id" }
        );
      }
    },
    [progressMap, user]
  );

  const recordStudySession = useCallback(
    async (payload: {
      deckId: string | null;
      mode: StudyMode;
      cardsStudied: number;
      correctCount: number;
      xpEarned: number;
      durationSeconds: number;
    }) => {
      const nowIso = new Date().toISOString();
      const today = todayIsoDate();

      // Calculate updated streak & XP
      let nextStreak = profile.current_streak;
      if (!profile.last_study_date) {
        nextStreak = 1;
      } else {
        const diff = daysBetween(profile.last_study_date, today);
        if (diff === 1) nextStreak = profile.current_streak + 1;
        else if (diff > 1) nextStreak = 1;
        else if (diff === 0 && nextStreak === 0) nextStreak = 1;
      }
      const nextLongest = Math.max(profile.longest_streak, nextStreak);
      const nextProfile: Profile = {
        ...profile,
        current_streak: nextStreak,
        longest_streak: nextLongest,
        total_xp: profile.total_xp + payload.xpEarned,
        last_study_date: today,
      };

      setProfile(nextProfile);

      const newSession: StudySession = {
        id: crypto.randomUUID(),
        deck_id: payload.deckId,
        mode: payload.mode,
        cards_studied: payload.cardsStudied,
        correct_count: payload.correctCount,
        xp_earned: payload.xpEarned,
        duration_seconds: payload.durationSeconds,
        studied_at: nowIso,
      };

      setSessions((prev) => {
        const next = [newSession, ...prev].slice(0, 60);
        if (!user) {
          localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(next));
          localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(nextProfile));
        }
        return next;
      });

      if (user && supabase) {
        const safeDeckId =
          payload.deckId && !payload.deckId.startsWith("local-")
            ? payload.deckId
            : null;
        await Promise.all([
          supabase.from("lexora_study_sessions").insert({
            user_id: user.id,
            deck_id: safeDeckId,
            mode: payload.mode,
            cards_studied: payload.cardsStudied,
            correct_count: payload.correctCount,
            xp_earned: payload.xpEarned,
            duration_seconds: payload.durationSeconds,
            studied_at: nowIso,
          }),
          supabase
            .from("lexora_profiles")
            .update({
              current_streak: nextProfile.current_streak,
              longest_streak: nextProfile.longest_streak,
              total_xp: nextProfile.total_xp,
              last_study_date: nextProfile.last_study_date,
              updated_at: nowIso,
            })
            .eq("id", user.id),
        ]);
      }
    },
    [profile, user]
  );

  const updateDailyGoal = useCallback(
    async (goal: number) => {
      const clamped = Math.max(5, Math.min(200, goal));
      const nextProfile = { ...profile, daily_goal: clamped };
      setProfile(nextProfile);
      if (user && supabase) {
        await supabase
          .from("lexora_profiles")
          .update({ daily_goal: clamped, updated_at: new Date().toISOString() })
          .eq("id", user.id);
      } else {
        localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(nextProfile));
      }
    },
    [profile, user]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      loading,
      syncStatus,
      profile,
      decks,
      cardsByDeck,
      progressMap,
      sessions,
      theme,
      toggleTheme,
      signIn,
      signUp,
      signOut,
      refreshData,
      createDeck,
      deleteDeck,
      addCardsToDeck,
      deleteCard,
      recordCardReview,
      recordStudySession,
      updateDailyGoal,
    }),
    [
      user,
      loading,
      syncStatus,
      profile,
      decks,
      cardsByDeck,
      progressMap,
      sessions,
      theme,
      toggleTheme,
      signIn,
      signUp,
      signOut,
      refreshData,
      createDeck,
      deleteDeck,
      addCardsToDeck,
      deleteCard,
      recordCardReview,
      recordStudySession,
      updateDailyGoal,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
