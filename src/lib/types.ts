export type StudyMode = "flashcard" | "quiz" | "dictation" | "speaking";

export type CardStatus = "new" | "learning" | "review" | "mastered";

export interface Profile {
  id: string;
  display_name: string;
  daily_goal: number;
  current_streak: number;
  longest_streak: number;
  total_xp: number;
  last_study_date: string | null;
}

export interface Deck {
  id: string;
  user_id: string | null;
  title: string;
  description: string;
  category: string;
  level: string;
  is_public: boolean;
  created_at: string;
}

export interface Card {
  id: string;
  deck_id: string;
  term: string;
  phonetic: string;
  part_of_speech: string;
  meaning: string;
  example: string;
  example_translation: string;
  created_at?: string;
}

export interface CardProgress {
  card_id: string;
  deck_id: string;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  status: CardStatus;
  next_review_at: string;
  last_reviewed_at: string | null;
}

export interface StudySession {
  id: string;
  deck_id: string | null;
  mode: StudyMode;
  cards_studied: number;
  correct_count: number;
  xp_earned: number;
  duration_seconds: number;
  studied_at: string;
}

export interface LearningPath {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  verified: boolean;
  category: string;
  level: string;
  deckIds: string[];
  accentHue: "teal" | "indigo" | "amber";
}

export type AppView =
  | { name: "home" }
  | { name: "courses" }
  | { name: "path"; pathId: string }
  | { name: "created" }
  | { name: "decks" }
  | { name: "deck"; deckId: string }
  | { name: "study"; deckId: string; mode: StudyMode }
  | { name: "progress" }
  | { name: "leaderboard" };
