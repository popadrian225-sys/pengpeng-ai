"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BookOpen, Calendar, Github, Sparkles } from "lucide-react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

interface DigestRecord {
  id: string;
  type: "daily_report" | "github_hot";
  report_date: string;
  title: string;
  summary?: string | null;
  content: string;
  updated_at?: string;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-bold text-[var(--text-primary)]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="px-1.5 py-0.5 rounded-md bg-[var(--bg-subtle)] text-xs font-mono text-teal-700 dark:text-teal-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const m = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      if (m) {
        parts.push(
          <a
            key={key++}
            href={m[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal-700 dark:text-teal-400 underline decoration-teal-600/40 underline-offset-2 hover:decoration-teal-600 font-medium"
          >
            {m[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function cleanDigestContent(raw: string, title: string): string {
  const lines = raw.split(/\r?\n/);
  const norm = (s: string) => s.replace(/^#+\s*/, "").replace(/\s+/g, "").trim();
  const titleNorm = norm(title);

  let i = 0;
  // 1. 跳过开头空行
  while (i < lines.length && !lines[i].trim()) i++;

  // 2. 如果首行是重复的大标题（与文章 title 相同或以 # 开头包含标题），去掉
  if (i < lines.length) {
    const firstNorm = norm(lines[i]);
    if (
      firstNorm === titleNorm ||
      (lines[i].trim().startsWith("#") &&
        (firstNorm.includes(titleNorm) || titleNorm.includes(firstNorm)))
    ) {
      i++;
      while (i < lines.length && !lines[i].trim()) i++;
    }
  }

  // 3. 如果紧接着是私人助手口吻开场白（如「长官，早上好...」），整段去掉
  if (i < lines.length) {
    const line = lines[i].trim();
    if (/^(长官|老板|主人|早安|早上好|Hi|Hello)[，,！!。\s]/i.test(line)) {
      while (i < lines.length && lines[i].trim()) i++;
      while (i < lines.length && !lines[i].trim()) i++;
    }
  }

  return lines.slice(i).join("\n").trim() || raw;
}

function SimpleMarkdown({ content, title = "" }: { content: string; title?: string }) {
  const cleaned = cleanDigestContent(content, title);
  const lines = cleaned.split(/\r?\n/);
  const nodes: React.ReactNode[] = [];
  let listItems: React.ReactNode[] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length > 0) {
      nodes.push(
        <ul key={`${keyPrefix}-ul`} className="space-y-2 pl-5 list-disc text-sm text-[var(--text-secondary)] leading-relaxed">
          {listItems}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`empty-${idx}`);
      return;
    }

    if (/^---+$/.test(line)) {
      flushList(`hr-${idx}`);
      nodes.push(<hr key={`hr-${idx}`} className="border-[var(--border-color)] my-4" />);
      return;
    }

    if (line.startsWith("### ")) {
      flushList(`h3-${idx}`);
      nodes.push(
        <h3 key={`h3-${idx}`} className="text-base font-bold pt-3 text-[var(--text-primary)]">
          {renderInlineMarkdown(line.slice(4))}
        </h3>
      );
      return;
    }

    if (line.startsWith("## ")) {
      flushList(`h2-${idx}`);
      nodes.push(
        <h2 key={`h2-${idx}`} className="text-lg font-black pt-4 text-[var(--text-primary)]">
          {renderInlineMarkdown(line.slice(3))}
        </h2>
      );
      return;
    }

    if (line.startsWith("# ")) {
      flushList(`h1-${idx}`);
      nodes.push(
        <h1 key={`h1-${idx}`} className="text-xl font-black pt-2 text-[var(--text-primary)]">
          {renderInlineMarkdown(line.slice(2))}
        </h1>
      );
      return;
    }

    if (line.startsWith("> ")) {
      flushList(`q-${idx}`);
      nodes.push(
        <blockquote
          key={`q-${idx}`}
          className="rounded-xl bg-[var(--bg-surface)] border-l-4 border-teal-600 px-4 py-2.5 text-sm text-[var(--text-secondary)]"
        >
          {renderInlineMarkdown(line.slice(2))}
        </blockquote>
      );
      return;
    }

    const listMatch = line.match(/^([-*]|\d+\.)\s+(.*)$/);
    if (listMatch) {
      listItems.push(
        <li key={`li-${idx}`}>{renderInlineMarkdown(listMatch[2])}</li>
      );
      return;
    }

    flushList(`p-${idx}`);
    nodes.push(
      <p key={`p-${idx}`} className="text-sm text-[var(--text-secondary)] leading-relaxed">
        {renderInlineMarkdown(line)}
      </p>
    );
  });

  flushList("end");
  return <div className="space-y-3">{nodes}</div>;
}

function DigestsContent() {
  const searchParams = useSearchParams();
  const initialType =
    searchParams.get("type") === "github_hot" ? "github_hot" : "daily_report";

  const [activeType, setActiveType] = useState<"daily_report" | "github_hot">(
    initialType
  );
  const [records, setRecords] = useState<DigestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!isSupabaseConfigured) {
        setLoading(false);
        return;
      }
      const sb = getSupabaseClient();
      if (!sb) {
        setLoading(false);
        return;
      }
      const { data } = await sb
        .from("daily_digests")
        .select("*")
        .order("report_date", { ascending: false })
        .limit(60);

      if (mounted && data) {
        setRecords(data as DigestRecord[]);
      }
      if (mounted) setLoading(false);
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(
    () => records.filter((r) => r.type === activeType),
    [records, activeType]
  );

  const selected = useMemo(
    () => filtered.find((r) => r.id === selectedId) || filtered[0] || null,
    [filtered, selectedId]
  );

  return (
    <div className="space-y-6">
      {/* 页头 */}
      <section className="rounded-[24px] bg-[var(--bg-card)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF4D6] dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            每日早 7:00 自动准点出刊
          </div>
          <h1 className="text-2xl font-black tracking-tight">每日精选专栏</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            每天早上 7:00 自动同步「AI 精选日报」与「昨日 GitHub 高星开源榜」，支持往期归档随时翻阅。
          </p>
        </div>

        {/* 双栏目胶囊切换 */}
        <div className="inline-flex items-center p-1 rounded-full bg-[var(--bg-surface)] shrink-0">
          <button
            onClick={() => {
              setActiveType("daily_report");
              setSelectedId(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeType === "daily_report"
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            每日 AI 日报
          </button>
          <button
            onClick={() => {
              setActiveType("github_hot");
              setSelectedId(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeType === "github_hot"
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Github className="w-3.5 h-3.5" />
            GitHub 高星榜
          </button>
        </div>
      </section>

      {loading ? (
        <div className="rounded-[24px] bg-[var(--bg-card)] p-12 text-center text-sm text-[var(--text-muted)]">
          正在加载每日精选档案...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[24px] bg-[var(--bg-card)] p-12 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-[var(--bg-surface)] mx-auto flex items-center justify-center text-[var(--text-muted)]">
            {activeType === "daily_report" ? (
              <BookOpen className="w-6 h-6" />
            ) : (
              <Github className="w-6 h-6" />
            )}
          </div>
          <h2 className="text-base font-bold">
            首期{activeType === "daily_report" ? "「每日 AI 日报」" : "「GitHub 高星榜」"}即将出刊
          </h2>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
            砰砰AI 每日早 7:00 准点更新精选内容与往期归档，敬请期待。
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 左侧：往期日期列表 */}
          <aside className="lg:col-span-4 space-y-2">
            {filtered.map((item) => {
              const active = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left rounded-[20px] p-4 transition-all cursor-pointer ${
                    active
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <div
                    className={`text-[11px] font-mono inline-flex items-center gap-1 ${
                      active
                        ? "text-white/70 dark:text-zinc-600"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    <Calendar className="w-3 h-3" />
                    {item.report_date}
                  </div>
                  <div className="text-sm font-bold mt-1 line-clamp-2">
                    {item.title}
                  </div>
                </button>
              );
            })}
          </aside>

          {/* 右侧：Markdown 正文阅读区 */}
          <article className="lg:col-span-8 rounded-[24px] bg-[var(--bg-card)] p-6 sm:p-8 space-y-5">
            {selected && (
              <>
                <div className="pb-4 border-b border-[var(--border-color)] space-y-2">
                  <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] font-semibold text-teal-700 dark:text-teal-400">
                      {selected.type === "daily_report"
                        ? "每日 AI 日报"
                        : "昨日 GitHub 高星榜"}
                    </span>
                    <span className="font-mono">{selected.report_date}</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black leading-snug">
                    {selected.title}
                  </h2>
                </div>

                <SimpleMarkdown content={selected.content} title={selected.title} />
              </>
            )}
          </article>
        </div>
      )}
    </div>
  );
}

export default function DigestsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[24px] bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
          正在加载每日精选...
        </div>
      }
    >
      <DigestsContent />
    </Suspense>
  );
}
