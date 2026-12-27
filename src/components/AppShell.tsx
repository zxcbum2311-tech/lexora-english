"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Cloud,
  CloudOff,
  Download,
  Flame,
  Home,
  LogOut,
  Moon,
  Plus,
  Smartphone,
  Sun,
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
  children: React.ReactNode;
}

export function AppShell({
  view,
  onNavigate,
  onOpenAuth,
  onOpenCreateDeck,
  children,
}: AppShellProps) {
  const { user, profile, syncStatus, theme, toggleTheme, signOut } = useApp();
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
    { id: "home", label: "Tổng quan", icon: Home, target: { name: "home" } as AppView },
    { id: "decks", label: "Bộ thẻ", icon: BookOpen, target: { name: "decks" } as AppView },
    { id: "progress", label: "Tiến độ", icon: BarChart3, target: { name: "progress" } as AppView },
  ];

  const isNavActive = (id: string) => {
    if (id === "decks" && (view.name === "decks" || view.name === "deck" || view.name === "study")) {
      return true;
    }
    return view.name === id;
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-canvas text-ink">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 border-r border-border bg-surface px-4 py-6 justify-between z-20">
        <div className="space-y-8">
          {/* Brand */}
          <button
            onClick={() => onNavigate({ name: "home" })}
            className="flex items-center gap-3 px-2 text-left group"
          >
            <img
              src="/icon.svg"
              alt="Lexora"
              className="w-8 h-8 rounded-lg shrink-0"
            />
            <div>
              <div className="text-base font-semibold tracking-tight leading-none">
                Lexora
              </div>
              <div className="text-xs text-ink-muted mt-1">
                English Studio
              </div>
            </div>
          </button>

          {/* Primary Action */}
          <button
            onClick={onOpenCreateDeck}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent text-accent-ink px-4 py-2.5 text-sm font-medium transition-opacity hover:opacity-90"
          >
            <Plus className="w-4 h-4" />
            Tạo bộ từ mới
          </button>

          {/* Nav Links */}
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
                      ? "bg-accent-soft text-accent"
                      : "text-ink-muted hover:text-ink hover:bg-surface-subtle"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer utilities */}
        <div className="space-y-3 pt-4 border-t border-border">
          <button
            onClick={handleInstallClick}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors"
          >
            <Smartphone className="w-4 h-4" />
            Cài đặt lên điện thoại
          </button>

          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-1.5 text-xs text-ink-muted">
              {syncStatus === "cloud" ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-accent" />
                  <span>Đã đồng bộ</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5" />
                  <span>Lưu máy cục bộ</span>
                </>
              )}
            </div>
            <button
              onClick={toggleTheme}
              aria-label="Đổi giao diện sáng tối"
              className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>

          {user ? (
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-surface-subtle">
              <div className="min-w-0">
                <div className="text-xs font-medium truncate">
                  {profile.display_name}
                </div>
                <div className="text-[11px] text-ink-muted truncate">
                  {user.email}
                </div>
              </div>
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
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-border text-xs font-medium hover:bg-surface-subtle transition-colors"
            >
              <UserIcon className="w-3.5 h-3.5" />
              Đăng nhập đồng bộ
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 h-14 bg-surface/90 backdrop-blur-md border-b border-border">
        <button
          onClick={() => onNavigate({ name: "home" })}
          className="flex items-center gap-2.5"
        >
          <img src="/icon.svg" alt="Lexora" className="w-7 h-7 rounded-lg" />
          <span className="font-semibold tracking-tight text-sm">Lexora</span>
        </button>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-warm-soft text-warm text-xs font-medium">
            <Flame className="w-3.5 h-3.5" />
            <span>{profile.current_streak}</span>
          </div>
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
      <main className="flex-1 md:pl-60 pb-24 md:pb-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-9">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-surface/95 backdrop-blur-md border-t border-border pb-safe">
        <div className="grid grid-cols-4 h-14 max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.target)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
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
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-muted hover:text-accent"
          >
            <Plus className="w-5 h-5" />
            <span>Tạo mới</span>
          </button>
        </div>
      </nav>

      {/* PWA Install Guide Modal */}
      {showInstallGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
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
