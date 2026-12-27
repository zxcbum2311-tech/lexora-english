"use client";

import React, { useState } from "react";
import { Cloud, X } from "lucide-react";
import { useApp } from "@/lib/store";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { signIn, signUp } = useApp();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      if (mode === "signin") {
        const res = await signIn(email.trim(), password);
        if (res.error) setError(res.error);
        else onClose();
      } else {
        const res = await signUp(email.trim(), password, displayName.trim());
        if (res.error) setError(res.error);
        else if (res.needsConfirmation) {
          setNotice(
            "Tài khoản đã được tạo. Kiểm tra email để xác nhận hoặc đăng nhập ngay nếu xác nhận email đang tắt."
          );
        } else {
          onClose();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-surface border border-border p-6 space-y-5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
              <Cloud className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold">
                {mode === "signin" ? "Đăng nhập đồng bộ" : "Tạo tài khoản mới"}
              </h2>
              <p className="text-xs text-ink-muted">
                Lưu tiến độ SRS, streak và bộ từ vựng trên Supabase
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "signup" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink-muted">
                Tên hiển thị
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ví dụ: Minh Anh"
                className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-ink-muted">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm outline-none focus:border-accent"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-ink-muted">
              Mật khẩu
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm outline-none focus:border-accent"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-xs text-accent">
              {notice}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-accent text-accent-ink py-2.5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {submitting
              ? "Đang xử lý..."
              : mode === "signin"
              ? "Đăng nhập"
              : "Tạo tài khoản"}
          </button>
        </form>

        <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-ink-muted">
          <span>
            {mode === "signin" ? "Chưa có tài khoản?" : "Đã có tài khoản?"}
          </span>
          <button
            type="button"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError(null);
              setNotice(null);
            }}
            className="font-medium text-accent hover:underline"
          >
            {mode === "signin" ? "Đăng ký miễn phí" : "Đăng nhập ngay"}
          </button>
        </div>
      </div>
    </div>
  );
}
