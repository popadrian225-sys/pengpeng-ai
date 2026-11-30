"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Clock,
  Gift,
  LogIn,
  LogOut,
  MessageSquare,
  Moon,
  Newspaper,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { useAppStore } from "@/lib/store";

const NAV_ITEMS = [
  { href: "/", label: "实时资讯", icon: Newspaper },
  { href: "/deals", label: "Token 羊毛", icon: Gift },
  { href: "/resets", label: "重置监控", icon: Clock },
  { href: "/community", label: "交流社区", icon: MessageSquare },
];

export function Navbar() {
  const pathname = usePathname();
  const {
    mode,
    theme,
    toggleTheme,
    user,
    loginDemoUser,
    loginWithOAuth,
    loginWithEmailOtp,
    logout,
  } = useAppStore();

  const [loginOpen, setLoginOpen] = useState(false);
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [authMsg, setAuthMsg] = useState("");

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginDemoUser(nickname || "AI 极客");
    setNickname("");
    setLoginOpen(false);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    const res = await loginWithEmailOtp(email.trim());
    setAuthMsg(res.message);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--border-color)] bg-[var(--bg-card)]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-600 to-emerald-500 flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <div className="font-bold text-sm sm:text-base tracking-tight">
                砰砰AI
              </div>
              <div className="text-[10px] text-[var(--text-muted)] hidden sm:block">
                资讯 · 羊毛 · 重置 · 社区
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-teal-600/12 text-teal-700 dark:text-teal-300 font-semibold"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <span
              title={
                mode === "supabase"
                  ? "已连接 Supabase 云端数据库"
                  : "本地体验模式：填上 Supabase 环境变量即可切换云端模式"
              }
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                mode === "supabase"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30"
                  : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  mode === "supabase" ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              {mode === "supabase" ? "云端在线" : "本地体验"}
            </span>

            <button
              onClick={toggleTheme}
              aria-label="切换深浅色"
              className="p-2 rounded-lg border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-2 pl-1">
                <span className="text-xs sm:text-sm font-medium max-w-[96px] truncate">
                  {user.username}
                </span>
                <button
                  onClick={logout}
                  title="退出登录"
                  className="p-2 rounded-lg border border-[var(--border-color)] text-[var(--text-muted)] hover:text-rose-400 hover:border-rose-500/40 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setAuthMsg("");
                  setLoginOpen(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                登录
              </button>
            )}
          </div>
        </div>

        {/* Mobile Bottom Tab Bar inside Header */}
        <nav className="flex md:hidden border-t border-[var(--border-color)] px-2 py-1.5 justify-around">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-md text-[11px] font-medium ${
                  active ? "text-indigo-400" : "text-[var(--text-muted)]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* 登录弹窗 */}
      {loginOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">登录 砰砰AI</h2>
              <button
                onClick={() => setLoginOpen(false)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {mode === "local" ? (
              <form onSubmit={handleDemoSubmit} className="space-y-4">
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  当前为<strong>本地体验模式</strong>（尚未配置 Supabase）。输入任意昵称即可立即体验发帖、回复、爆料羊毛与打卡；输入「站长」可体验管理员删帖权限。
                </p>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="输入你的昵称（例如：老王 / 站长）"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm focus:outline-none focus:border-indigo-500"
                  autoFocus
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  立即进入社区
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => loginWithOAuth("github")}
                    className="py-2.5 px-3 rounded-xl border border-[var(--border-color)] hover:bg-[var(--bg-subtle)] text-sm font-medium cursor-pointer"
                  >
                    GitHub 登录
                  </button>
                  <button
                    onClick={() => loginWithOAuth("google")}
                    className="py-2.5 px-3 rounded-xl border border-[var(--border-color)] hover:bg-[var(--bg-subtle)] text-sm font-medium cursor-pointer"
                  >
                    Google 登录
                  </button>
                </div>
                <div className="relative text-center text-xs text-[var(--text-muted)]">
                  <span className="bg-[var(--bg-card)] px-2 relative z-10">
                    或使用邮箱免密登录
                  </span>
                  <div className="absolute inset-x-0 top-1/2 border-t border-[var(--border-color)]" />
                </div>
                <form onSubmit={handleEmailSubmit} className="space-y-3">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium cursor-pointer"
                  >
                    发送登录链接
                  </button>
                </form>
                {authMsg && (
                  <p className="text-xs text-emerald-400 text-center">{authMsg}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
