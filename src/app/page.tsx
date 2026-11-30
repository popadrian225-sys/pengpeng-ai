"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  Flame,
  Gift,
  MessageSquare,
  Search,
  Share2,
  Sparkles,
  ThumbsUp,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { DailyDigestModal } from "@/components/DailyDigestModal";
import {
  formatCountdown,
  formatRelativeTime,
  SIGNAL_META,
} from "@/lib/format";
import type { SignalType } from "@/lib/types";

const FILTER_TABS: Array<{ key: "all" | "featured" | SignalType; label: string }> = [
  { key: "all", label: "全部动态" },
  { key: "featured", label: "精选速递" },
  { key: "model_release", label: "模型发布" },
  { key: "free_perk", label: "免费福利" },
  { key: "open_source", label: "开源项目" },
  { key: "tool", label: "效率工具" },
  { key: "paper", label: "论文" },
];

export default function HomePage() {
  const { news, upvotedNewsIds, toggleUpvoteNews, deals, resets, posts } =
    useAppStore();
  const [activeFilter, setActiveFilter] = useState<
    "all" | "featured" | SignalType
  >("all");
  const [query, setQuery] = useState("");
  const [digestOpen, setDigestOpen] = useState(false);

  const filteredNews = useMemo(() => {
    const q = query.trim().toLowerCase();
    return news.filter((item) => {
      if (activeFilter === "featured" && !item.is_featured) return false;
      if (
        activeFilter !== "all" &&
        activeFilter !== "featured" &&
        item.signal_type !== activeFilter
      ) {
        return false;
      }
      if (!q) return true;
      const hay = `${item.title} ${item.title_zh ?? ""} ${item.summary_zh ?? ""} ${item.source_name} ${item.tags.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [news, activeFilter, query]);

  const totalDealCny = useMemo(
    () =>
      deals
        .filter((d) => d.status === "approved")
        .reduce((sum, d) => sum + (d.estimated_value_cny || 0), 0),
    [deals]
  );

  // 统计每条资讯在社区里的关联讨论数
  const discussCountByNewsId = useMemo(() => {
    const map = new Map<string, number>();
    posts.forEach((p) => {
      if (p.related_news_id) {
        map.set(p.related_news_id, (map.get(p.related_news_id) || 0) + 1);
      }
    });
    return map;
  }, [posts]);

  const latestFetchedAt = useMemo(() => {
    const times = news
      .map((n) => n.fetched_at || n.published_at)
      .filter(Boolean)
      .sort()
      .reverse();
    return times[0] || null;
  }, [news]);

  return (
    <div className="space-y-8">
      {/* 顶部极简暖灰大圆角概览 */}
      <section className="rounded-[24px] bg-[var(--bg-card)] p-6 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF4D6] dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                每 30 分钟自动中文速递
              </span>
              {latestFetchedAt && (
                <span className="text-xs text-[var(--text-muted)]">
                  最近巡检更新：{formatRelativeTime(latestFetchedAt)}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              AI 实时资讯、免费 Token 羊毛与重置工作台
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              高信噪比聚合全球 AI 动态，附带众包核验的白嫖额度卡册与主流模型重置日历。
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <Link
              href="/deals"
              className="rounded-2xl bg-[var(--bg-surface)] px-4 py-3 hover:scale-[1.02] transition-transform"
            >
              <div className="text-[11px] text-[var(--text-muted)]">可领羊毛</div>
              <div className="text-xl font-black text-teal-700 dark:text-teal-400 mt-0.5">
                ¥{totalDealCny}+
              </div>
            </Link>
            <Link
              href="/resets"
              className="rounded-2xl bg-[var(--bg-surface)] px-4 py-3 hover:scale-[1.02] transition-transform"
            >
              <div className="text-[11px] text-[var(--text-muted)]">重置监控</div>
              <div className="text-xl font-black text-[var(--text-primary)] mt-0.5">
                {resets.length} 款
              </div>
            </Link>
            <Link
              href="/community"
              className="rounded-2xl bg-[var(--bg-surface)] px-4 py-3 hover:scale-[1.02] transition-transform"
            >
              <div className="text-[11px] text-[var(--text-muted)]">社区热议</div>
              <div className="text-xl font-black text-[var(--text-primary)] mt-0.5">
                {posts.length} 帖
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 主体两栏布局 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        {/* 左侧：实时资讯流 */}
        <div className="lg:col-span-8 space-y-4">
          {/* 搜索 + 生成今日早报图 */}
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索模型、厂商、开源项目或关键词..."
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[var(--bg-card)] text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/15 dark:focus:ring-zinc-100/20"
              />
            </div>
            <button
              onClick={() => setDigestOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              生成今日早报图
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  activeFilter === tab.key
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-semibold"
                    : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* 资讯列表（无边框暖灰大圆角纸感卡） */}
          <div className="space-y-3.5">
            {filteredNews.length === 0 ? (
              <div className="rounded-[22px] bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
                暂无匹配的资讯，试试切换筛选条件或清空搜索词。
              </div>
            ) : (
              filteredNews.map((item) => {
                const signal = SIGNAL_META[item.signal_type] || SIGNAL_META.news;
                const upvoted = upvotedNewsIds.includes(item.id);
                const discussCount = discussCountByNewsId.get(item.id) || 0;
                const displayTitle = item.title_zh || item.title;
                const discussHref = `/community?discuss=${encodeURIComponent(
                  item.id
                )}&title=${encodeURIComponent(
                  displayTitle
                )}&url=${encodeURIComponent(item.source_url)}`;

                return (
                  <article
                    key={item.id}
                    className="group rounded-[22px] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]/75 p-5 transition-colors"
                  >
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${signal.badgeClass}`}
                      >
                        {signal.label}
                      </span>
                      {item.is_featured && (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#FFC247]/25 text-amber-800 dark:text-amber-300 text-[11px] font-semibold">
                          <Flame className="w-3 h-3" /> 精选
                        </span>
                      )}
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        {item.source_name}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        · {formatRelativeTime(item.published_at)}
                      </span>
                    </div>

                    <a
                      href={item.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block"
                    >
                      <h2 className="text-base sm:text-lg font-bold leading-snug group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                        {displayTitle}
                      </h2>
                    </a>

                    {item.title_zh && item.title !== item.title_zh && (
                      <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-1">
                        {item.title}
                      </p>
                    )}

                    {item.summary_zh && (
                      <p className="text-sm text-[var(--text-secondary)] mt-2.5 leading-relaxed">
                        {item.summary_zh}
                      </p>
                    )}

                    <div className="mt-4 pt-3 border-t border-[var(--border-color)]/80 flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {item.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] text-[11px] text-[var(--text-secondary)]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleUpvoteNews(item.id)}
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                            upvoted
                              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                              : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          {item.upvotes}
                        </button>
                        <Link
                          href={discussHref}
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                            discussCount > 0
                              ? "bg-teal-600/12 text-teal-700 dark:text-teal-300"
                              : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          {discussCount > 0 ? `讨论 (${discussCount})` : "讨论"}
                        </Link>
                        <a
                          href={item.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--bg-surface)] hover:bg-zinc-900 hover:text-white dark:hover:bg-zinc-100 dark:hover:text-zinc-900 transition-colors"
                        >
                          原文
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>

        {/* 右侧边栏：羊毛快报 + 重置速览 */}
        <aside className="lg:col-span-4 space-y-5">
          {/* 热门 Token 羊毛 */}
          <div className="rounded-[24px] bg-[var(--bg-card)] p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="font-bold text-sm flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-amber-500" />
                今日必薅 Token 羊毛
              </h3>
              <Link
                href="/deals"
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                全部 →
              </Link>
            </div>
            <div className="space-y-2.5">
              {deals.slice(0, 3).map((deal) => (
                <a
                  key={deal.id}
                  href={deal.claim_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-2xl bg-[var(--bg-surface)] p-3.5 hover:scale-[1.01] transition-transform"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{deal.provider}</span>
                    <span className="text-xs font-extrabold text-teal-700 dark:text-teal-400">
                      {deal.display_value}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                    {deal.quota_text}
                  </p>
                </a>
              ))}
            </div>
          </div>

          {/* 主流模型重置速览 */}
          <div className="rounded-[24px] bg-[var(--bg-card)] p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="font-bold text-sm flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                模型额度重置速览
              </h3>
              <Link
                href="/resets"
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                日历 →
              </Link>
            </div>
            <div className="space-y-2">
              {resets.slice(0, 4).map((r) => (
                <Link
                  key={r.id}
                  href="/resets"
                  className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--bg-surface)] px-3.5 py-3 hover:scale-[1.01] transition-transform"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      {r.product_name}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {r.kpi.typical_interval}
                    </div>
                  </div>
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--bg-card)] text-[var(--text-secondary)] shrink-0">
                    {formatCountdown(r.next_reset_at)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <DailyDigestModal
        open={digestOpen}
        onClose={() => setDigestOpen(false)}
        news={news}
        totalDealCny={totalDealCny}
      />
    </div>
  );
}
