"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import type {
  ResetCalendarEvent,
  ResetEventType,
  ResetSourcePost,
} from "@/lib/types";

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];

function getBeijingTodayStr(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return parts; // YYYY-MM-DD
}

function formatMonthDay(dateStr: string): { monthDay: string; year: string } {
  const [y, m, d] = dateStr.split("-");
  return { monthDay: `${Number(m)} 月 ${Number(d)} 日`, year: y };
}

function getEventStyle(type: ResetEventType) {
  switch (type) {
    case "quota_reset":
      return {
        cellBg:
          "bg-emerald-500/12 dark:bg-emerald-500/15 hover:bg-emerald-500/20",
        pillBg:
          "bg-emerald-600/15 text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-300",
        dot: "bg-emerald-500",
      };
    case "card_grant":
      return {
        cellBg: "bg-sky-500/12 dark:bg-sky-500/15 hover:bg-sky-500/20",
        pillBg:
          "bg-sky-600/15 text-sky-700 dark:bg-sky-500/25 dark:text-sky-300",
        dot: "bg-sky-500",
      };
    case "estimated_reset":
    case "estimated_card":
    default:
      return {
        cellBg: "bg-amber-500/12 dark:bg-amber-500/15 hover:bg-amber-500/20",
        pillBg:
          "bg-amber-600/15 text-amber-800 dark:bg-amber-500/25 dark:text-amber-300",
        dot: "bg-amber-500",
      };
  }
}

function SourcePostCard({
  post,
  compact = false,
}: {
  post: ResetSourcePost;
  compact?: boolean;
}) {
  const [showEn, setShowEn] = useState(false);
  return (
    <div
      className={`rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)]/70 ${
        compact ? "p-3.5" : "p-4"
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-full bg-teal-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
            {post.author_initial}
          </div>
          <div className="min-w-0 leading-tight">
            <div className="text-xs font-semibold truncate">
              {post.author_name}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] truncate">
              {post.author_handle}
            </div>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[11px] text-[var(--text-secondary)] shrink-0">
          {post.post_tag}
        </span>
      </div>

      <p
        className={`${
          compact ? "text-xs" : "text-sm"
        } font-medium leading-relaxed text-[var(--text-primary)]`}
      >
        {post.summary_zh}
      </p>

      <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
        <span>{post.posted_at_bjt}</span>
        <a
          href={post.post_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 text-teal-600 dark:text-teal-400 hover:underline font-medium"
        >
          查看原帖
          <ArrowUpRight className="w-3 h-3" />
        </a>
      </div>

      {post.original_en && (
        <div className="mt-2.5 pt-2 border-t border-[var(--border-color)]/70">
          <button
            onClick={() => setShowEn((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {showEn ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
            英文原文
          </button>
          {showEn && (
            <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed font-mono bg-[var(--bg-subtle)]/60 rounded-lg p-2.5">
              {post.original_en}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function ResetsPage() {
  const { resets, reportResetStatus } = useAppStore();
  const todayStr = useMemo(() => getBeijingTodayStr(), []);

  const [activeSlug, setActiveSlug] = useState<string>(
    resets[0]?.slug || "codex"
  );
  const current = useMemo(
    () => resets.find((r) => r.slug === activeSlug) || resets[0],
    [resets, activeSlug]
  );

  // 月历当前年月（默认落在最新记录所在月份）
  const latestEventDate = current?.events[0]?.date || todayStr;
  const [viewYear, setViewYear] = useState<number>(() =>
    Number(latestEventDate.slice(0, 4))
  );
  const [viewMonth, setViewMonth] = useState<number>(() =>
    Number(latestEventDate.slice(5, 7))
  );
  const [selectedDate, setSelectedDate] = useState<string>(latestEventDate);
  const [showRelatedPosts, setShowRelatedPosts] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [feedbackTip, setFeedbackTip] = useState("");

  // 切换产品时同步跳到该产品最新记录日
  const handleSelectProduct = (slug: string) => {
    setActiveSlug(slug);
    const target = resets.find((r) => r.slug === slug);
    const targetDate = target?.events[0]?.date || todayStr;
    setSelectedDate(targetDate);
    setViewYear(Number(targetDate.slice(0, 4)));
    setViewMonth(Number(targetDate.slice(5, 7)));
    setShowRelatedPosts(false);
  };

  // 构建 7 列月历网格（周一为每周第一天）
  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth - 1, 1);
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const startWeekday = (firstDay.getDay() + 6) % 7; // 0 = 周一 ... 6 = 周日
    const prevMonthDays = new Date(viewYear, viewMonth - 1, 0).getDate();

    const cells: Array<{
      dateStr: string;
      dayNum: number;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const pm = viewMonth === 1 ? 12 : viewMonth - 1;
      const py = viewMonth === 1 ? viewYear - 1 : viewYear;
      cells.push({
        dateStr: `${py}-${String(pm).padStart(2, "0")}-${String(d).padStart(
          2,
          "0"
        )}`,
        dayNum: d,
        inCurrentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        dateStr: `${viewYear}-${String(viewMonth).padStart(2, "0")}-${String(
          d
        ).padStart(2, "0")}`,
        dayNum: d,
        inCurrentMonth: true,
      });
    }

    const remain = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remain; d++) {
      const nm = viewMonth === 12 ? 1 : viewMonth + 1;
      const ny = viewMonth === 12 ? viewYear + 1 : viewYear;
      cells.push({
        dateStr: `${ny}-${String(nm).padStart(2, "0")}-${String(d).padStart(
          2,
          "0"
        )}`,
        dayNum: d,
        inCurrentMonth: false,
      });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const eventByDate = useMemo(() => {
    const map = new Map<string, ResetCalendarEvent>();
    (current?.events || []).forEach((ev) => map.set(ev.date, ev));
    return map;
  }, [current]);

  // 本月频次统计
  const monthSummary = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth).padStart(2, "0")}`;
    const inMonth = (current?.events || []).filter((e) =>
      e.date.startsWith(prefix)
    );
    const quotaCount = inMonth.filter((e) => e.type === "quota_reset").length;
    const cardCount = inMonth.filter((e) => e.type === "card_grant").length;
    const estCount = inMonth.filter(
      (e) => e.type === "estimated_reset" || e.type === "estimated_card"
    ).length;
    const parts: string[] = [];
    if (quotaCount > 0) parts.push(`额度重置 ${quotaCount} 次`);
    if (cardCount > 0) parts.push(`发重置卡 ${cardCount} 次`);
    if (estCount > 0) parts.push(`推算记录 ${estCount} 次`);
    return parts.length > 0 ? `本月 ${parts.join(" · ")}` : "本月暂无记录";
  }, [current, viewYear, viewMonth]);

  const selectedEvent = eventByDate.get(selectedDate) || null;
  const selectedFmt = formatMonthDay(selectedDate);

  const changeMonth = (delta: number) => {
    let nm = viewMonth + delta;
    let ny = viewYear;
    if (nm < 1) {
      nm = 12;
      ny -= 1;
    } else if (nm > 12) {
      nm = 1;
      ny += 1;
    }
    setViewYear(ny);
    setViewMonth(nm);
  };

  const jumpToDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    setViewYear(Number(dateStr.slice(0, 4)));
    setViewMonth(Number(dateStr.slice(5, 7)));
    setShowRelatedPosts(false);
  };

  const handleFeedback = async (status: "ok" | "delay") => {
    if (!current) return;
    await reportResetStatus(current.id, status);
    setFeedbackTip(
      status === "ok"
        ? `已记录你对 ${current.product_name} 的「准点重置」实测反馈！`
        : `已记录你对 ${current.product_name} 的「疑似延迟」反馈！`
    );
    setTimeout(() => setFeedbackTip(""), 3000);
  };

  if (!current) return null;

  return (
    <div className="space-y-6">
      {/* 1. 页头与时区声明 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">重置监控</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {current.monitor_subtitle}
          </p>
        </div>
        <span className="text-xs text-[var(--text-muted)] shrink-0">
          全部为北京时间 · GMT+8
        </span>
      </div>

      {/* 2. 产品分段切换导航（Segmented Tabs） */}
      <div className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-color)] overflow-x-auto max-w-full">
        {resets.map((item) => {
          const active = item.slug === current.slug;
          return (
            <button
              key={item.slug}
              onClick={() => handleSelectProduct(item.slug)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                active
                  ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {item.short_tab}
            </button>
          );
        })}
      </div>

      {/* 3. 主状态 Hero 横幅（左右双栏大圆角卡） */}
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 左栏：结论与适用范围 */}
          <div className="lg:col-span-7 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              {current.status_banner_text}
            </div>

            <h2 className="text-xl sm:text-2xl font-bold tracking-tight leading-snug">
              {current.latest_headline}
            </h2>

            <p className="text-sm text-[var(--text-secondary)]">
              <span className="text-[var(--text-muted)]">适用范围：</span>
              <span className="font-medium text-[var(--text-primary)]">
                {current.plan_scope}
              </span>
            </p>

            <p className="text-xs text-[var(--text-muted)] leading-relaxed pt-1">
              {current.disclaimer}
            </p>

            {/* 社区实测快捷反馈 */}
            <div className="pt-2 flex items-center gap-2 flex-wrap">
              <button
                onClick={() => handleFeedback("ok")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-color)] text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                实测准点恢复 ({current.confirm_ok_count})
              </button>
              <button
                onClick={() => handleFeedback("delay")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-color)] text-xs font-medium text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                反馈延迟 ({current.confirm_delay_count})
              </button>
            </div>
            {feedbackTip && (
              <div className="text-xs text-emerald-500">{feedbackTip}</div>
            )}
          </div>

          {/* 右栏：嵌入式原帖引用卡 */}
          <div className="lg:col-span-5">
            <SourcePostCard post={current.featured_post} />
          </div>
        </div>
      </section>

      {/* 4. 90 天统计 KPI 分段横条（4列或3列自适应） */}
      <section className="space-y-1.5">
        <div
          className={`rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] grid divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-color)] ${
            current.supports_reset_card
              ? "grid-cols-2 sm:grid-cols-4"
              : "grid-cols-1 sm:grid-cols-3"
          }`}
        >
          <div className="p-4 sm:px-5">
            <div className="text-xs text-[var(--text-muted)]">
              近 90 天额度重置
            </div>
            <div className="text-xl font-bold mt-1 text-teal-600 dark:text-teal-400">
              {current.kpi.resets_90d} 次
            </div>
          </div>

          {current.supports_reset_card && (
            <div className="p-4 sm:px-5">
              <div className="text-xs text-[var(--text-muted)]">
                近 90 天发重置卡
              </div>
              <div className="text-xl font-bold mt-1 text-sky-600 dark:text-sky-400">
                {current.kpi.cards_90d ?? 0} 次
              </div>
            </div>
          )}

          <div className="p-4 sm:px-5">
            <div className="text-xs text-[var(--text-muted)]">通常间隔</div>
            <div className="text-xl font-bold mt-1">
              {current.kpi.typical_interval}
            </div>
          </div>

          <div className="p-4 sm:px-5">
            <div className="text-xs text-[var(--text-muted)]">上次额度重置</div>
            <div className="text-xl font-bold mt-1">
              {current.kpi.last_reset_date}
            </div>
          </div>
        </div>
        <p className="text-[11px] text-[var(--text-muted)] pl-1">
          推算记录也计入统计。
        </p>
      </section>

      {/* 5. 重置日历与日期详情双栏区 */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold">重置日历</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            点日期查看当天的重置、发卡和原帖。
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-color)] overflow-hidden">
          {/* 左栏：7 列月视图网格（约 58% 宽） */}
          <div className="lg:col-span-7 p-4 sm:p-5 space-y-4">
            {/* 月历控制头 */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <div className="text-base font-bold">
                  {viewYear} 年 {viewMonth} 月
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">
                  {monthSummary}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {selectedDate !== latestEventDate ? (
                  <button
                    onClick={() => jumpToDate(latestEventDate)}
                    className="px-2.5 py-1 rounded-lg border border-[var(--border-color)] text-xs font-medium text-teal-600 dark:text-teal-400 hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    最近记录
                  </button>
                ) : (
                  <button
                    onClick={() => jumpToDate(todayStr)}
                    className="px-2.5 py-1 rounded-lg border border-[var(--border-color)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    今天
                  </button>
                )}
                <button
                  onClick={() => changeMonth(-1)}
                  aria-label="上个月"
                  className="p-1.5 rounded-lg border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => changeMonth(1)}
                  aria-label="下个月"
                  className="p-1.5 rounded-lg border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 星期标题 */}
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[var(--text-muted)]">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1">
                  周{w}
                </div>
              ))}
            </div>

            {/* 日期网格 */}
            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell) => {
                const ev = eventByDate.get(cell.dateStr);
                const isSelected = cell.dateStr === selectedDate;
                const isToday = cell.dateStr === todayStr;
                const style = ev ? getEventStyle(ev.type) : null;

                return (
                  <button
                    key={cell.dateStr}
                    onClick={() => {
                      setSelectedDate(cell.dateStr);
                      setShowRelatedPosts(false);
                    }}
                    className={`min-h-[64px] sm:min-h-[72px] rounded-xl p-1.5 flex flex-col justify-between text-left transition-all cursor-pointer border ${
                      isSelected
                        ? "border-teal-600 dark:border-teal-400 ring-1 ring-teal-600/40"
                        : "border-transparent"
                    } ${
                      ev
                        ? style!.cellBg
                        : "bg-[var(--bg-subtle)]/45 hover:bg-[var(--bg-subtle)]"
                    } ${!cell.inCurrentMonth ? "opacity-40" : ""}`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-xs font-semibold ${
                          isToday
                            ? "text-teal-600 dark:text-teal-400"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      {isToday && (
                        <span
                          title="今天"
                          className="w-1.5 h-1.5 rounded-full bg-teal-600 dark:bg-teal-400"
                        />
                      )}
                    </div>

                    {ev && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-medium truncate w-full text-center ${style!.pillBg}`}
                      >
                        {ev.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 底部图例 Legend */}
            <div className="pt-2 flex items-center gap-4 flex-wrap text-[11px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                额度重置
              </span>
              {current.supports_reset_card && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                  发重置卡
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                已预告或推算，到账未核实
              </span>
            </div>
          </div>

          {/* 右栏：日期详情面板（约 42% 宽） */}
          <div className="lg:col-span-5 p-4 sm:p-5 flex flex-col">
            {/* 顶部固定日期头 */}
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--border-color)]">
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold">{selectedFmt.monthDay}</span>
                {selectedDate === todayStr && (
                  <span className="px-2 py-0.5 rounded-full bg-teal-600/15 text-teal-600 dark:text-teal-400 text-[11px] font-medium">
                    今天
                  </span>
                )}
              </div>
              <span className="text-sm text-[var(--text-muted)] font-mono">
                {selectedFmt.year}
              </span>
            </div>

            {selectedEvent ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                        getEventStyle(selectedEvent.type).pillBg
                      }`}
                    >
                      {selectedEvent.confirmed_by}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {selectedEvent.label}
                    </span>
                  </div>
                  <h3 className="text-base font-bold">{selectedEvent.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {selectedEvent.time_note}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    适用范围：{selectedEvent.scope}
                  </p>
                </div>

                <SourcePostCard post={selectedEvent.primary_post} compact />

                {/* 关联多帖折叠展开 */}
                {selectedEvent.related_posts &&
                  selectedEvent.related_posts.length > 0 && (
                    <div className="space-y-2.5">
                      <button
                        onClick={() => setShowRelatedPosts((v) => !v)}
                        className="w-full py-2 px-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/50 hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-secondary)] flex items-center justify-between cursor-pointer"
                      >
                        <span>
                          {showRelatedPosts
                            ? "收起关联原帖"
                            : `另有 ${selectedEvent.related_posts.length} 条相关原帖，最早 ${selectedEvent.related_posts[0].posted_at_bjt}`}
                        </span>
                        {showRelatedPosts ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </button>

                      {showRelatedPosts && (
                        <div className="space-y-2.5">
                          {selectedEvent.related_posts.map((rp, idx) => (
                            <SourcePostCard key={idx} post={rp} compact />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-10 space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-muted)]">
                  <Calendar className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">这一天没有记录</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    点击左侧有色日期格，查看当天的重置详情与官方原帖。
                  </p>
                </div>
                {current.events[0] && (
                  <button
                    onClick={() => jumpToDate(current.events[0].date)}
                    className="px-3 py-1.5 rounded-lg bg-teal-600/15 text-teal-600 dark:text-teal-400 text-xs font-medium hover:bg-teal-600/25 cursor-pointer"
                  >
                    查看最近一条记录（{current.events[0].date}）
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6. 底部规则手风琴与监控状态页脚 */}
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
        <button
          onClick={() => setRulesOpen((v) => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[var(--bg-subtle)]/40 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold">
            {rulesOpen ? (
              <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
            )}
            时间是怎么推算的？
          </span>
          <span className="text-xs text-[var(--text-muted)]">来源与规则</span>
        </button>

        {rulesOpen && (
          <div className="px-5 pb-5 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--border-color)] text-xs text-[var(--text-secondary)] leading-relaxed">
            <div className="space-y-1 pt-3">
              <div className="font-semibold text-[var(--text-primary)]">
                有原话按原话
              </div>
              <p>
                官方人员明确写明生效时间或确认发卡完成时，直接标注为「已确认」并附带原帖链接与英文原文对照。
              </p>
            </div>
            <div className="space-y-1 pt-3">
              <div className="font-semibold text-[var(--text-primary)]">
                没写时间按习惯
              </div>
              <p>
                若官方未发公开公告但社区多人实测到账，则标记为「推算记录」（暖色），提醒用户到账状态尚未经官方核实。
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-[var(--text-primary)]">
                已生效与等待中
              </div>
              <p>
                发卡与全量重置通常按账号分批灰度推送，发帖时间不等于所有账号精确到账时间，可能存在数小时延迟。
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-[var(--text-primary)]">
                持续跟踪公开帖子
              </div>
              <p>
                本站仅整理公开渠道与社区反馈的重置节奏，不预测未公布的重置计划。发现新公告欢迎到社区「重置/限额」板块爆料。
              </p>
            </div>
          </div>
        )}
      </section>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-muted)] px-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          监控正常 · 统一按北京时间 (GMT+8) 展示
        </span>
        <span>砰砰AI 社区整理 · 非 {current.vendor} 官方页面</span>
      </div>
    </div>
  );
}
