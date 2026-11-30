import type { CommunityNode, DealCycle, SignalType } from "./types";

export const SIGNAL_META: Record<
  SignalType,
  { label: string; badgeClass: string }
> = {
  model_release: {
    label: "模型发布",
    badgeClass:
      "bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30",
  },
  open_source: {
    label: "开源项目",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
  },
  free_perk: {
    label: "免费福利",
    badgeClass:
      "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
  },
  tool: {
    label: "效率工具",
    badgeClass:
      "bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
  },
  paper: {
    label: "论文研究",
    badgeClass:
      "bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30",
  },
  news: {
    label: "行业动态",
    badgeClass:
      "bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-500/15 dark:text-slate-300 dark:border-slate-500/30",
  },
};

export const CYCLE_LABEL: Record<DealCycle, string> = {
  once: "一次性领取",
  daily: "每日刷新",
  weekly: "每周刷新",
  monthly: "每月刷新",
};

export const NODE_META: Record<
  CommunityNode,
  { label: string; desc: string; colorClass: string }
> = {
  deals: {
    label: "羊毛爆料",
    desc: "免费 Token、算力白嫖、避坑实测",
    colorClass:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
  },
  resets: {
    label: "重置/限额",
    desc: "Claude / Codex / Antigravity 额度刷新交流",
    colorClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
  },
  tools: {
    label: "AI 工具讨论",
    desc: "模型评测、工作流、Agent 与提示词实战",
    colorClass:
      "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30",
  },
  feedback: {
    label: "站务反馈",
    desc: "推荐新信源、报失效链接、功能建议",
    colorClass:
      "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-500/15 dark:text-slate-300 dark:border-slate-500/30",
  },
};

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "刚刚";
  if (mins < 60) return `${mins} 分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  return new Date(iso).toLocaleDateString("zh-CN");
}

export function formatBeijingTime(iso?: string | null): string {
  if (!iso) return "按账号首次使用滚动计算";
  try {
    return new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatCountdown(targetIso?: string | null, nowMs?: number): string {
  if (!targetIso) return "滚动窗口";
  const current = nowMs ?? Date.now();
  const diff = new Date(targetIso).getTime() - current;
  if (diff <= 0) return "即将刷新 / 已到点";
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (days > 0) return `${days}天 ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}
