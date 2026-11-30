"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  Flame,
  Github,
  Info,
  Lightbulb,
  Sparkles,
  Star,
} from "lucide-react";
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

interface ParsedGithubProject {
  rank: number;
  repo: string;
  starsShort: string;
  growthShort: string;
  growthDetail: string;
  url: string;
  desc: string;
  forNormalUser?: string;
  caution?: string;
}

function sanitizePrivateTerms(text: string): string {
  return text
    .replace(/和长官日常用的/g, "和大家日常用的")
    .replace(/长官/g, "大家");
}

function parseGithubDigest(raw: string): {
  highlight: string | null;
  projects: ParsedGithubProject[];
} {
  const lines = raw.split(/\r?\n/);

  // 1. 提取表格行 | 1 | owner/repo | ... | ... | https://github.com/... |
  const tableRows: Array<{
    rank: number;
    repo: string;
    starsRaw: string;
    growthRaw: string;
    url: string;
  }> = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|") || !trimmed.endsWith("|")) continue;
    const cols = trimmed
      .slice(1, -1)
      .split("|")
      .map((c) => c.trim());
    if (cols.length < 5) continue;
    const rankNum = Number(cols[0]);
    if (!Number.isInteger(rankNum) || rankNum <= 0) continue;
    const urlMatch = cols[4].match(/https?:\/\/[^\s)]+/);
    tableRows.push({
      rank: rankNum,
      repo: cols[1].replace(/[`*]/g, "").trim(),
      starsRaw: cols[2],
      growthRaw: cols[3],
      url: urlMatch ? urlMatch[0] : `https://github.com/${cols[1].trim()}`,
    });
  }

  // 2. 提取「一句话说明」中的中文介绍（按编号或仓库名匹配）
  const descByRepo = new Map<string, string>();
  const descByRank = new Map<number, string>();
  let inDescSection = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^##\s+.*(一句话说明|项目说明|项目介绍)/.test(trimmed)) {
      inDescSection = true;
      continue;
    }
    if (inDescSection && /^##\s+/.test(trimmed)) {
      inDescSection = false;
      continue;
    }
    if (!inDescSection) continue;

    const m = trimmed.match(/^(\d+)\.\s+([^\s：:]+)[：:]\s*(.+)$/);
    if (m) {
      const rankNum = Number(m[1]);
      const repoKey = m[2].replace(/[`*]/g, "").trim().toLowerCase();
      const body = sanitizePrivateTerms(m[3].trim());
      descByRepo.set(repoKey, body);
      descByRank.set(rankNum, body);
    }
  }

  // 2.5 提取「对普通人有什么用」大白话
  const plainByRepo = new Map<string, string>();
  const plainByRank = new Map<number, string>();
  let inPlainSection = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^##\s+.*对普通人有什么用/.test(trimmed)) {
      inPlainSection = true;
      continue;
    }
    if (inPlainSection && /^##\s+/.test(trimmed)) {
      inPlainSection = false;
      continue;
    }
    if (!inPlainSection) continue;

    const m = trimmed.match(/^(\d+)\.\s+([^\s：:]+)[：:]\s*(.+)$/);
    if (m) {
      const rankNum = Number(m[1]);
      const repoKey = m[2].replace(/[`*]/g, "").trim().toLowerCase();
      const body = sanitizePrivateTerms(m[3].trim());
      plainByRepo.set(repoKey, body);
      plainByRank.set(rankNum, body);
    }
  }

  // 3. 提取「本期最大看点」
  let highlight: string | null = null;
  for (const line of lines) {
    const m = line.trim().match(/^[-*]?\s*本期最大看点[：:]\s*(.+)$/);
    if (m) {
      highlight = sanitizePrivateTerms(m[1].trim());
      break;
    }
  }

  // 4. 组装精炼卡片数据
  const projects: ParsedGithubProject[] = tableRows.map((row) => {
    const starsMatch = row.starsRaw.match(/约?\s*([\d.,]+[kKmM]?)/);
    const starsShort = starsMatch ? starsMatch[1] : row.starsRaw.slice(0, 12);

    const growthMatch = row.growthRaw.match(
      /((?:今日|本周|24\s*小时|日均|11\s*月\s*\d+\s*日)?\s*\+[\d.,]+[kKmM]?)/
    );
    const growthShort = growthMatch
      ? growthMatch[1].replace(/\s+/g, " ").trim()
      : "飙升中";

    const fullDesc =
      descByRepo.get(row.repo.toLowerCase()) ||
      descByRank.get(row.rank) ||
      row.growthRaw;

    const cautionSplit = fullDesc.split(/注意[：:]/);
    const desc = cautionSplit[0].trim();
    const caution =
      cautionSplit.length > 1 ? cautionSplit.slice(1).join("注意：").trim() : undefined;

    const forNormalUser =
      plainByRepo.get(row.repo.toLowerCase()) ||
      plainByRank.get(row.rank) ||
      undefined;

    return {
      rank: row.rank,
      repo: row.repo,
      starsShort,
      growthShort,
      growthDetail: row.growthRaw,
      url: row.url,
      desc,
      forNormalUser,
      caution,
    };
  });

  return { highlight, projects };
}

function GithubHotBoard({ content }: { content: string }) {
  const { highlight, projects } = useMemo(
    () => parseGithubDigest(content),
    [content]
  );

  if (projects.length === 0) {
    return <SimpleMarkdown content={content} />;
  }

  return (
    <div className="space-y-5">
      {/* 本期最大看点导语卡 */}
      {highlight && (
        <div className="rounded-2xl bg-[#FFF4D6] dark:bg-amber-500/15 p-4 sm:p-5 space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-300">
            <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            本期最大看点
          </div>
          <p className="text-sm text-amber-950/90 dark:text-amber-100/90 leading-relaxed">
            {highlight}
          </p>
        </div>
      )}

      {/* 排行榜项目卡片列表 */}
      <div className="space-y-3.5">
        {projects.map((proj) => {
          const isTop1 = proj.rank === 1;
          const isTop3 = proj.rank <= 3;
          const [owner, repoName] = proj.repo.includes("/")
            ? proj.repo.split("/")
            : ["", proj.repo];

          return (
            <div
              key={proj.repo}
              className="rounded-[20px] bg-[var(--bg-surface)] p-5 space-y-3.5 transition-all hover:shadow-sm"
            >
              {/* 顶部行：排名 + 仓库名 + 星标胶囊 + 直达按钮 */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-black flex items-center justify-center shrink-0 ${
                      isTop1
                        ? "bg-[#FFC247] text-zinc-900"
                        : isTop3
                        ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                        : "bg-[var(--bg-card)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {proj.rank}
                  </span>

                  <a
                    href={proj.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 group"
                  >
                    <div className="text-base sm:text-lg font-bold tracking-tight truncate group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                      {owner && (
                        <span className="font-medium text-[var(--text-muted)]">
                          {owner} /{" "}
                        </span>
                      )}
                      <span>{repoName}</span>
                    </div>
                  </a>
                </div>

                {/* 右侧星标与增速指标 */}
                <div className="flex items-center gap-2 flex-wrap pl-10 sm:pl-0 shrink-0">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-card)] text-xs font-bold text-[var(--text-primary)]">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    {proj.starsShort}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-xs font-semibold">
                    <Flame className="w-3 h-3" />
                    {proj.growthShort}
                  </span>
                  <a
                    href={proj.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 text-white text-xs font-semibold transition-colors"
                  >
                    GitHub
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* 大白话中文介绍 */}
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {proj.desc}
              </p>

              {/* 对普通人有什么帮助（醒目薄荷绿大白话条） */}
              {proj.forNormalUser && (
                <div className="rounded-xl bg-teal-50/90 dark:bg-teal-500/12 border border-teal-200/70 dark:border-teal-500/25 px-3.5 py-2.5 text-xs text-teal-950 dark:text-teal-200 leading-relaxed flex items-start gap-2">
                  <Lightbulb className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-teal-800 dark:text-teal-300">
                      对普通人有什么帮助：
                    </span>
                    <span>{proj.forNormalUser}</span>
                  </div>
                </div>
              )}

              {/* 贴士/注意事项条 */}
              {proj.caution && (
                <div className="rounded-xl bg-[var(--bg-card)] px-3.5 py-2.5 text-xs text-[var(--text-muted)] leading-relaxed flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                  <span>{proj.caution}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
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
  while (i < lines.length && !lines[i].trim()) i++;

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

  if (i < lines.length) {
    const line = lines[i].trim();
    if (/^(长官|老板|主人|早安|早上好|Hi|Hello)[，,！!。\s]/i.test(line)) {
      while (i < lines.length && lines[i].trim()) i++;
      while (i < lines.length && !lines[i].trim()) i++;
    }
  }

  return sanitizePrivateTerms(lines.slice(i).join("\n").trim() || raw);
}

function SimpleMarkdown({ content, title = "" }: { content: string; title?: string }) {
  const cleaned = cleanDigestContent(content, title);
  const lines = cleaned.split(/\r?\n/);
  const nodes: React.ReactNode[] = [];
  let listItems: React.ReactNode[] = [];
  let tableBuffer: string[][] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length > 0) {
      nodes.push(
        <ul
          key={`${keyPrefix}-ul`}
          className="space-y-2 pl-5 list-disc text-sm text-[var(--text-secondary)] leading-relaxed"
        >
          {listItems}
        </ul>
      );
      listItems = [];
    }
  };

  const flushTable = (keyPrefix: string) => {
    if (tableBuffer.length > 0) {
      const [header, ...bodyRows] = tableBuffer;
      nodes.push(
        <div
          key={`${keyPrefix}-tbl`}
          className="overflow-x-auto rounded-2xl bg-[var(--bg-surface)] my-3"
        >
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-color)] text-[var(--text-muted)]">
                {header.map((cell, ci) => (
                  <th key={ci} className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]/60">
              {bodyRows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-3.5 py-2.5 text-[var(--text-secondary)]">
                      {renderInlineMarkdown(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      tableBuffer = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();

    if (line.startsWith("|") && line.endsWith("|")) {
      flushList(`tbl-${idx}`);
      const cells = line
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim());
      if (cells.every((c) => /^:?-+:?$/.test(c))) return;
      tableBuffer.push(cells);
      return;
    } else {
      flushTable(`pre-${idx}`);
    }

    if (!line) {
      flushList(`empty-${idx}`);
      return;
    }

    if (/^---+$/.test(line)) {
      flushList(`hr-${idx}`);
      nodes.push(
        <hr key={`hr-${idx}`} className="border-[var(--border-color)] my-4" />
      );
      return;
    }

    if (line.startsWith("### ")) {
      flushList(`h3-${idx}`);
      nodes.push(
        <h3
          key={`h3-${idx}`}
          className="text-base font-bold pt-3 text-[var(--text-primary)]"
        >
          {renderInlineMarkdown(line.slice(4))}
        </h3>
      );
      return;
    }

    if (line.startsWith("## ")) {
      flushList(`h2-${idx}`);
      nodes.push(
        <h2
          key={`h2-${idx}`}
          className="text-lg font-black pt-4 text-[var(--text-primary)]"
        >
          {renderInlineMarkdown(line.slice(3))}
        </h2>
      );
      return;
    }

    if (line.startsWith("# ")) {
      flushList(`h1-${idx}`);
      nodes.push(
        <h1
          key={`h1-${idx}`}
          className="text-xl font-black pt-2 text-[var(--text-primary)]"
        >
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
      <p
        key={`p-${idx}`}
        className="text-sm text-[var(--text-secondary)] leading-relaxed"
      >
        {renderInlineMarkdown(line)}
      </p>
    );
  });

  flushList("end");
  flushTable("end");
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
          <aside className="lg:col-span-3 space-y-2">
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

          {/* 右侧：内容阅读区 */}
          <article className="lg:col-span-9 rounded-[24px] bg-[var(--bg-card)] p-6 sm:p-8 space-y-6">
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

                {selected.type === "github_hot" ? (
                  <GithubHotBoard content={selected.content} />
                ) : (
                  <SimpleMarkdown
                    content={selected.content}
                    title={selected.title}
                  />
                )}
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
