"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  BookOpen,
  BookMarked,
  Cloud,
  Download,
  Flame,
  FolderOpen,
  GraduationCap,
  Home,
  Languages,
  LogOut,
  Moon,
  Plus,
  Smartphone,
  Sun,
  Trophy,
  User as UserIcon,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import type { AppView } from "@/lib/types";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface AppShellProps {
  view: AppView;
  onNavigate: (view: AppView) => void;
  onOpenAuth: () => void;
  onOpenCreateDeck: () => void;
  onOpenDictionary: () => void;
  children: React.ReactNode;
}

export function AppShell({
  view,
  onNavigate,
  onOpenAuth,
  onOpenCreateDeck,
  onOpenDictionary,
  children,
}: AppShellProps) {
  const { user, profile, progressMap, theme, toggleTheme, signOut } = useApp();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const learnedCount = useMemo(
    () =>
      Object.values(progressMap).filter((p) => p.repetitions > 0).length,
    [progressMap]
  );

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    } else {
      setShowInstallGuide(true);
    }
  };

  const navItems = [
    { id: "home", label: "Trang chủ", icon: Home, target: { name: "home" } as AppView },
    { id: "courses", label: "Khoá học", icon: GraduationCap, target: { name: "courses" } as AppView },
    { id: "created", label: "Đã tạo", icon: FolderOpen, target: { name: "created" } as AppView },
    { id: "progress", label: "Tiến độ", icon: BarChart3, target: { name: "progress" } as AppView },
    { id: "leaderboard", label: "Xếp hạng", icon: Trophy, target: { name: "leaderboard" } as AppView },
  ];

  const isNavActive = (id: string) => {
    if (id === "courses" && (view.name === "courses" || view.name === "path" || view.name === "decks" || view.name === "deck" || view.name === "study")) {
      return true;
    }
    return view.name === id;
  };

  const initialLetter = (profile.display_name || "L").charAt(0).toUpperCase();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-canvas text-ink">
      {/* Desktop Left Sidebar — OpenQuiz-inspired 3-zone structure */}
      <aside className="hidden md:flex md:w-[236px] md:flex-col md:fixed md:inset-y-0 border-r border-border/80 bg-surface px-3.5 py-5 justify-between z-20">
        {/* Top Zone: Brand + Primary Navigation */}
        <div className="space-y-6">
          <button
            onClick={() => onNavigate({ name: "home" })}
            className="flex items-center gap-2.5 px-2 text-left"
          >
            <img
              src="/icon.svg"
              alt="Lexora"
              className="w-7 h-7 rounded-lg shrink-0"
            />
            <span className="text-base font-semibold tracking-tight">
              Lexora
            </span>
          </button>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.target)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? "bg-surface-subtle text-ink"
                      : "text-ink-muted hover:text-ink hover:bg-surface-subtle/60"
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] ${
                      active ? "text-accent" : "text-ink-muted"
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Zone: Quick Actions + Utilities + User Footer */}
        <div className="space-y-4">
          {/* Quick Action Pills */}
          <div className="space-y-2 pt-3 border-t border-border/70">
            <button
              onClick={onOpenDictionary}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-ink text-canvas text-sm font-medium transition-opacity hover:opacity-90"
            >
              <Languages className="w-4 h-4" />
              <span>Tra từ</span>
            </button>
            <button
              onClick={onOpenCreateDeck}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-border text-sm font-medium text-ink-muted hover:text-ink hover:border-ink-muted/60 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo Bộ thẻ</span>
            </button>
            <button
              onClick={() => onNavigate({ name: "courses" })}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-border text-sm font-medium text-ink-muted hover:text-ink hover:border-ink-muted/60 transition-colors"
            >
              <BookMarked className="w-4 h-4" />
              <span>Lộ trình học</span>
            </button>
          </div>

          {/* Utility links */}
          <div className="space-y-1 pt-2 border-t border-border/70">
            <button
              onClick={toggleTheme}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-subtle/60 transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
              <span>{theme === "dark" ? "Giao diện sáng" : "Giao diện tối"}</span>
            </button>
            <button
              onClick={handleInstallClick}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-subtle/60 transition-colors"
            >
              <Smartphone className="w-4 h-4" />
              <span>Cài lên điện thoại</span>
            </button>
          </div>

          {/* User Profile Footer */}
          <div className="pt-2 border-t border-border/70">
            {user ? (
              <div className="flex items-center justify-between gap-2 px-1.5 py-1.5 rounded-xl hover:bg-surface-subtle/60 transition-colors">
                <button
                  onClick={() => onNavigate({ name: "progress" })}
                  className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                >
                  <div className="w-9 h-9 rounded-full bg-accent text-accent-ink font-semibold text-sm flex items-center justify-center shrink-0">
                    {initialLetter}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">
                      {profile.display_name}
                    </div>
                    <div className="flex items-center gap-2.5 text-[11px] text-ink-muted mt-0.5">
                      <span className="inline-flex items-center gap-0.5 text-warm">
                        <Flame className="w-3 h-3" />
                        {profile.current_streak}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-accent">
                        <BookOpen className="w-3 h-3" />
                        {learnedCount}
                      </span>
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => void signOut()}
                  title="Đăng xuất"
                  className="p-1.5 rounded-lg text-ink-muted hover:text-ink"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="w-full flex items-center gap-2.5 px-1.5 py-1.5 rounded-xl hover:bg-surface-subtle/60 transition-colors text-left"
              >
                <div className="w-9 h-9 rounded-full bg-accent-soft text-accent font-semibold text-sm flex items-center justify-center shrink-0">
                  {initialLetter}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate">
                    {profile.display_name}
                  </div>
                  <div className="flex items-center gap-2.5 text-[11px] text-ink-muted mt-0.5">
                    <span className="inline-flex items-center gap-0.5 text-warm">
                      <Flame className="w-3 h-3" />
                      {profile.current_streak}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-accent">
                      <BookOpen className="w-3 h-3" />
                      {learnedCount}
                    </span>
                    <span className="text-[10px] underline ml-auto">Đăng nhập</span>
                  </div>
                </div>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 h-14 bg-surface/95 backdrop-blur-md border-b border-border">
        <button
          onClick={() => onNavigate({ name: "home" })}
          className="flex items-center gap-2"
        >
          <img src="/icon.svg" alt="Lexora" className="w-7 h-7 rounded-lg" />
          <span className="font-semibold tracking-tight text-sm">Lexora</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={onOpenDictionary}
            aria-label="Tra từ"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-subtle text-xs font-medium mr-1"
          >
            <Languages className="w-3.5 h-3.5 text-accent" />
            <span>Tra từ</span>
          </button>
          <button
            onClick={handleInstallClick}
            aria-label="Cài ứng dụng"
            className="p-2 rounded-lg text-ink-muted hover:text-ink"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={toggleTheme}
            aria-label="Đổi giao diện"
            className="p-2 rounded-lg text-ink-muted hover:text-ink"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={user ? () => onNavigate({ name: "progress" }) : onOpenAuth}
            aria-label="Tài khoản"
            className="p-2 rounded-lg text-ink-muted hover:text-ink"
          >
            {user ? (
              <Cloud className="w-4 h-4 text-accent" />
            ) : (
              <UserIcon className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 md:pl-[236px] pb-24 md:pb-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-5 md:py-7">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-surface/95 backdrop-blur-md border-t border-border pb-safe">
        <div className="grid grid-cols-5 h-14 max-w-md mx-auto">
          {[
            { id: "home", label: "Trang chủ", icon: Home, target: { name: "home" } as AppView },
            { id: "courses", label: "Khoá học", icon: GraduationCap, target: { name: "courses" } as AppView },
            { id: "created", label: "Đã tạo", icon: FolderOpen, target: { name: "created" } as AppView },
            { id: "progress", label: "Tiến độ", icon: BarChart3, target: { name: "progress" } as AppView },
          ].map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.target)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                  active ? "text-accent" : "text-ink-muted"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            onClick={onOpenCreateDeck}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-ink-muted hover:text-accent"
          >
            <Plus className="w-5 h-5" />
            <span>Tạo thẻ</span>
          </button>
        </div>
      </nav>

      {/* PWA Install Guide Modal */}
      {showInstallGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-surface border border-border p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">
                Cài Lexora lên điện thoại
              </h3>
              <button
                onClick={() => setShowInstallGuide(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-ink-muted leading-relaxed">
              Lexora hỗ trợ cài đặt trực tiếp như một ứng dụng độc lập (PWA) mà không cần qua kho ứng dụng:
            </p>
            <div className="space-y-3 text-sm">
              <div className="p-3.5 rounded-xl bg-surface-subtle space-y-1">
                <div className="font-medium">Trên iPhone / iPad (Safari)</div>
                <p className="text-xs text-ink-muted">
                  Nhấn biểu tượng <strong>Chia sẻ (Share)</strong> ở thanh dưới cùng, sau đó chọn <strong>Thêm vào màn hình chính (Add to Home Screen)</strong>.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-surface-subtle space-y-1">
                <div className="font-medium">Trên Android (Chrome)</div>
                <p className="text-xs text-ink-muted">
                  Nhấn biểu tượng <strong>⋮ (Menu)</strong> ở góc trên bên phải và chọn <strong>Cài đặt ứng dụng (Install app)</strong>.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowInstallGuide(false)}
              className="w-full py-2.5 rounded-xl bg-accent text-accent-ink text-sm font-medium"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
