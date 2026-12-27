import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lexora — English Learning Studio",
    short_name: "Lexora",
    description:
      "Minimalist English learning workspace with spaced-repetition flashcards, quizzes, dictation, and speaking practice.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F9FA",
    theme_color: "#0F766E",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
