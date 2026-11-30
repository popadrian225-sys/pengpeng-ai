"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import type { DealCycle, TokenDeal } from "@/lib/types";

const CYCLE_SECTIONS: Array<{
  key: DealCycle;
  title: string;
  subtitle: string;
}> = [
  { key: "daily", title: "每天都能领", subtitle: "每日定时刷新，积少成多" },
  { key: "weekly", title: "每周都能领", subtitle: "按周重置的免费配额" },
  { key: "monthly", title: "每月都能领", subtitle: "按月刷新的资源包与福利" },
  { key: "once", title: "其他福利", subtitle: "新人专享赠金与限时限免" },
];

function formatVerifyDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}月${d.getDate()}日核实`;
}

function getNextMidnightCountdown(nowMs: number): string {
  const now = new Date(nowMs);
  const bjtStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  const [h, m] = bjtStr.split(":").map(Number);
  const remainMins = 24 * 60 - (h * 60 + m);
  const rh = Math.floor(remainMins / 60);
  const rm = remainMins % 60;
  return `还有 ${rh} 小时 ${rm} 分`;
}

export default function DealsPage() {
  const { deals, claimedDealMap, toggleClaimDeal, voteDeal, submitDeal } =
    useAppStore();

  const [query, setQuery] = useState("");
  const [onlyApi, setOnlyApi] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [cardPage, setCardPage] = useState(0);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [nowMs, setNowMs] = useState<number | null>(null);

  const rulesRef = useRef<HTMLDivElement | null>(null);

  // 提报表单
  const [provider, setProvider] = useState("");
  const [title, setTitle] = useState("");
  const [quotaText, setQuotaText] = useState("");
  const [valueCny, setValueCny] = useState("");
  const [isApiInput, setIsApiInput] = useState(true);
  const [modelsSummary, setModelsSummary] = useState("");
  const [cycle, setCycle] = useState<DealCycle>("daily");
  const [claimUrl, setClaimUrl] = useState("");
  const [reqsText, setReqsText] = useState("无需绑卡, 国内直连");
  const [description, setDescription] = useState("");

  useEffect(() => {
    setNowMs(Date.now());
    const t = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  // 顶部汇总统计
  const { remainingCny, claimedCny, claimedCount } = useMemo(() => {
    let rem = 0;
    let clm = 0;
    let cnt = 0;
    deals.forEach((d) => {
      const val = d.estimated_value_cny || 0;
      if (claimedDealMap[d.id]) {
        clm += val;
        cnt += 1;
      } else {
        rem += val;
      }
    });
    return { remainingCny: rem, claimedCny: clm, claimedCount: cnt };
  }, [deals, claimedDealMap]);

  // 过滤后的列表
  const filteredDeals = useMemo(() => {
    const q = query.trim().toLowerCase();
    return deals.filter((d) => {
      if (onlyApi && !d.is_api) return false;
      if (!q) return true;
      const hay = `${d.provider} ${d.title} ${d.models_summary} ${d.quota_text} ${d.requirements.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [deals, query, onlyApi]);

  // 卡册分页（每页 12 张，桌面 6×2）
  const CARDS_PER_PAGE = 12;
  const totalCardPages = Math.max(1, Math.ceil(deals.length / CARDS_PER_PAGE));
  const pagedCards = deals.slice(
    cardPage * CARDS_PER_PAGE,
    (cardPage + 1) * CARDS_PER_PAGE
  );

  // 点击卡册迷你卡片 -> 平滑滚动定位并展开对应条目
  const handleCardClick = (deal: TokenDeal) => {
    setQuery("");
    setOnlyApi(false);
    setExpandedId(deal.id);
    setTimeout(() => {
      const el = document.getElementById(`deal-row-${deal.id}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 60);
  };

  const scrollToRules = () => {
    setRulesOpen(true);
    setTimeout(() => {
      rulesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provider.trim() || !title.trim() || !claimUrl.trim()) return;
    const res = await submitDeal({
      provider,
      title,
      quota_text: quotaText || title,
      estimated_value_cny: valueCny ? Number(valueCny) : null,
      is_api: isApiInput,
      models_summary: modelsSummary,
      requirements: reqsText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
      cycle,
      claim_url: claimUrl,
      description,
    });
    setToast(res.message);
    if (res.ok) {
      setModalOpen(false);
      setProvider("");
      setTitle("");
      setQuotaText("");
      setValueCny("");
      setModelsSummary("");
      setClaimUrl("");
      setDescription("");
    }
    setTimeout(() => setToast(""), 3500);
  };

  return (
    <div className="space-y-6">
      {/* 1. 页头区 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Token 羊毛</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            能免费领的大模型额度，按官方价折成人民币，领完可点亮卡册记录。
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-teal-600/50 text-xs font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            提报一条羊毛
          </button>
          <button
            onClick={scrollToRules}
            className="px-3.5 py-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-teal-600/50 text-xs font-medium text-[var(--text-secondary)] transition-colors cursor-pointer"
          >
            怎么折算
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-500">
          {toast}
        </div>
      )}

      {/* 2. 顶部双栏核心仪表盘（左 1 : 右 2.6 非对称白卡） */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 左栏：汇总统计卡 */}
        <div className="lg:col-span-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-[var(--text-muted)]">
              今天还能领
            </div>
            <div className="text-4xl font-extrabold tracking-tight text-teal-600 dark:text-teal-400 mt-1.5">
              ¥{remainingCny}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[var(--border-color)] grid grid-cols-2 gap-3">
            <div>
              <div className="text-[11px] text-[var(--text-muted)]">
                已点亮折算
              </div>
              <div className="text-base font-bold mt-0.5">¥{claimedCny}</div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--text-muted)]">
                下次刷新
              </div>
              <div className="text-xs font-semibold text-[var(--text-secondary)] mt-1">
                {nowMs ? getNextMidnightCountdown(nowMs) : "每日 0 点刷新"}
              </div>
            </div>
          </div>
        </div>

        {/* 右栏：我的卡册（集换式迷你卡网格） */}
        <div className="lg:col-span-8 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-sm font-bold">我的卡册</span>
            <span className="text-xs text-[var(--text-muted)]">
              共 {deals.length} 张，已点亮{" "}
              <strong className="text-teal-600 dark:text-teal-400">
                {claimedCount}
              </strong>{" "}
              张 · 点击卡片直达对应羊毛
            </span>
          </div>

          {/* 浅灰卡册托盘 */}
          <div className="rounded-xl bg-[var(--bg-subtle)]/65 p-3">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {pagedCards.map((deal) => {
                const isLit = Boolean(claimedDealMap[deal.id]);
                return (
                  <button
                    key={deal.id}
                    onClick={() => handleCardClick(deal)}
                    title={`${deal.provider}：${deal.title}`}
                    className={`rounded-xl border p-2 flex flex-col items-center justify-between gap-1.5 transition-all cursor-pointer ${
                      isLit
                        ? "bg-[var(--bg-card)] border-teal-500/60 shadow-sm"
                        : "bg-[var(--bg-card)]/60 border-[var(--border-color)] opacity-65 grayscale hover:opacity-100 hover:grayscale-0"
                    }`}
                  >
                    <div className="w-full flex items-center justify-between">
                      <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 truncate">
                        {deal.display_value.replace("≈", "")}
                      </span>
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          isLit ? "bg-emerald-500" : "bg-slate-400/60"
                        }`}
                      />
                    </div>
                    <div
                      className={`w-7 h-7 rounded-lg ${deal.badge_color} text-white text-[11px] font-bold flex items-center justify-center shadow-xs`}
                    >
                      {deal.short_name.slice(0, 2)}
                    </div>
                    <span className="text-[10px] font-medium truncate w-full text-center">
                      {deal.short_name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {totalCardPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setCardPage((p) => Math.max(0, p - 1))}
                disabled={cardPage === 0}
                className="p-1 rounded-md text-[var(--text-muted)] disabled:opacity-30 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: totalCardPages }).map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCardPage(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === cardPage
                      ? "w-5 bg-teal-600 dark:bg-teal-400"
                      : "w-1.5 bg-[var(--border-color)]"
                  }`}
                />
              ))}
              <button
                onClick={() =>
                  setCardPage((p) => Math.min(totalCardPages - 1, p + 1))
                }
                disabled={cardPage === totalCardPages - 1}
                className="p-1 rounded-md text-[var(--text-muted)] disabled:opacity-30 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 3. 搜索与「能当 API 用」胶囊开关（右对齐清爽排布） */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-2.5">
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜平台、型号或用途"
            className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] text-xs focus:outline-none focus:border-teal-600"
          />
        </div>

        <button
          onClick={() => setOnlyApi((v) => !v)}
          className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer shrink-0 ${
            onlyApi
              ? "border-teal-600 bg-teal-600/12 text-teal-600 dark:text-teal-400"
              : "border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-teal-600/40"
          }`}
        >
          <span
            className={`w-3.5 h-3.5 rounded-full flex items-center justify-center border ${
              onlyApi
                ? "bg-teal-600 border-teal-600 text-white"
                : "border-[var(--text-muted)]"
            }`}
          >
            {onlyApi && <Check className="w-2.5 h-2.5" />}
          </span>
          能当 API 用
        </button>
      </div>

      {/* 4. 按周期分组的通栏宽条列表 */}
      <div className="space-y-6">
        {CYCLE_SECTIONS.map((sec) => {
          const items = filteredDeals.filter((d) => d.cycle === sec.key);
          if (items.length === 0) return null;

          return (
            <section key={sec.key} className="space-y-2.5">
              <div className="flex items-baseline justify-between px-1">
                <h2 className="text-base font-bold">{sec.title}</h2>
                <span className="text-xs text-[var(--text-muted)]">
                  {sec.subtitle}
                </span>
              </div>

              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] divide-y divide-[var(--border-color)] overflow-hidden">
                {items.map((deal) => {
                  const isExpanded = expandedId === deal.id;
                  const isClaimed = Boolean(claimedDealMap[deal.id]);

                  return (
                    <div
                      key={deal.id}
                      id={`deal-row-${deal.id}`}
                      className="transition-colors"
                    >
                      {/* 宽条主行：左图标 + 中左3行 + 中右大金额 + 最右CTA */}
                      <div
                        onClick={() =>
                          setExpandedId(isExpanded ? null : deal.id)
                        }
                        className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 hover:bg-[var(--bg-subtle)]/35 cursor-pointer"
                      >
                        {/* 1. 左侧品牌图标 */}
                        <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl ${deal.badge_color} text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs`}
                          >
                            {deal.short_name.slice(0, 2)}
                          </div>

                          {/* 2. 中左信息主体（3 行清晰层级） */}
                          <div className="min-w-0 flex-1 space-y-1">
                            {/* 第 1 行：加粗标题 + 紧迫橙红倒计时 */}
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-sm sm:text-base font-bold leading-snug">
                                {deal.provider} · {deal.title}
                              </h3>
                              {deal.expires_in_days != null && (
                                <span className="text-xs font-semibold text-orange-500">
                                  还剩 {deal.expires_in_days} 天
                                </span>
                              )}
                            </div>

                            {/* 第 2 行：可用模型单行摘要 */}
                            <p className="text-xs text-[var(--text-secondary)] truncate">
                              {deal.models_summary}
                            </p>

                            {/* 第 3 行：语义标签行 */}
                            <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-[var(--text-muted)]">
                              <span
                                className={`font-semibold ${
                                  deal.model_scope === "all"
                                    ? "text-teal-600 dark:text-teal-400"
                                    : "text-amber-600 dark:text-amber-400"
                                }`}
                              >
                                {deal.model_scope === "all"
                                  ? "所有模型"
                                  : "部分模型"}
                              </span>
                              {deal.requirements.map((req) => (
                                <React.Fragment key={req}>
                                  <span>·</span>
                                  <span>{req}</span>
                                </React.Fragment>
                              ))}
                              {deal.expire_date_text && (
                                <>
                                  <span>·</span>
                                  <span>{deal.expire_date_text}</span>
                                </>
                              )}
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5 text-[var(--text-secondary)]">
                                {formatVerifyDate(deal.verified_at)}
                                {isExpanded ? (
                                  <ChevronDown className="w-3 h-3" />
                                ) : (
                                  <ChevronRight className="w-3 h-3" />
                                )}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* 3 & 4. 中右大额人民币 + 最右 CTA 按钮 */}
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center justify-between sm:justify-end gap-3 pl-13 sm:pl-0 shrink-0"
                        >
                          <div className="text-left sm:text-right">
                            <div className="text-lg font-extrabold text-teal-600 dark:text-teal-400 leading-none">
                              {deal.display_value}
                            </div>
                            <button
                              onClick={() => toggleClaimDeal(deal.id)}
                              className={`mt-1 inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer ${
                                isClaimed
                                  ? "text-emerald-500"
                                  : "text-[var(--text-muted)] hover:text-teal-500"
                              }`}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              {isClaimed ? "已领点亮" : "领到了"}
                            </button>
                          </div>

                          <a
                            href={deal.claim_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold transition-colors shrink-0"
                          >
                            {deal.cta_type === "use" ? "去用" : "去领"}
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>

                      {/* 原地展开抽屉 */}
                      {isExpanded && (
                        <div className="px-4 sm:px-5 pb-4 pt-0">
                          <div className="rounded-xl bg-[var(--bg-subtle)]/65 p-4 space-y-3 text-xs">
                            <div className="rounded-lg bg-teal-600/10 border border-teal-600/20 px-3 py-2 text-teal-700 dark:text-teal-300 font-medium">
                              适用模型：{deal.models_summary}
                            </div>
                            <p className="text-[var(--text-secondary)] leading-relaxed">
                              <strong className="text-[var(--text-primary)]">
                                领取/使用步骤：
                              </strong>
                              {deal.claim_steps}
                            </p>
                            <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-[var(--border-color)]/70">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => voteDeal(deal.id, "valid")}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                                >
                                  <ThumbsUp className="w-3 h-3" />
                                  实测有效 ({deal.valid_votes})
                                </button>
                                <button
                                  onClick={() => voteDeal(deal.id, "expired")}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                                >
                                  <ThumbsDown className="w-3 h-3" />
                                  反馈失效 ({deal.expired_votes})
                                </button>
                              </div>
                              <a
                                href={deal.claim_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-teal-600 dark:text-teal-400 hover:underline inline-flex items-center gap-0.5"
                              >
                                {formatVerifyDate(deal.verified_at)}于官方页面
                                <ArrowUpRight className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        {filteredDeals.length === 0 && (
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
            没有匹配的羊毛条目，试试清空搜索词或关闭「能当 API 用」筛选。
          </div>
        )}
      </div>

      {/* 5. 底部规则手风琴 */}
      <div
        ref={rulesRef}
        className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden"
      >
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
            怎么折算、怎么核实？
          </span>
          <span className="text-xs text-[var(--text-muted)]">规则</span>
        </button>

        {rulesOpen && (
          <div className="px-5 pb-5 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--border-color)] text-xs text-[var(--text-secondary)] leading-relaxed">
            <div className="space-y-1 pt-3">
              <div className="font-semibold text-[var(--text-primary)]">
                人民币折算口径
              </div>
              <p>
                有明确官方定价的免费 Token 额度，按对应主力模型官网标准价折算为人民币（标注 ≈¥）；积分或 Neurons 等不可直接换算的保留原始单位。
              </p>
            </div>
            <div className="space-y-1 pt-3">
              <div className="font-semibold text-[var(--text-primary)]">
                卡册点亮机制
              </div>
              <p>
                点击「去领」完成领取后，点击「领到了」即可点亮上方卡册中的对应卡片。已领记录自动保存在浏览器本地，配置云端登录后跨设备同步。
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-[var(--text-primary)]">
                众包核验与失效下架
              </div>
              <p>
                每条羊毛都标有最近核实日期，社区用户可展开条目点击「实测有效」或「反馈失效」，失效反馈过多将触发核查。
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-[var(--text-primary)]">
                不收录范围
              </div>
              <p>
                仅收录厂商官方公开提供的免费层、体验包与正规活动，不收录任何来路不明的中转站、黑产号或需付费返佣的推广链接。
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 提报新羊毛弹窗 */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">提报一条免费 Token 羊毛</h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">
                    厂商 / 平台 *
                  </label>
                  <input
                    required
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    placeholder="如：硅基流动 / OpenRouter"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">
                    领取周期
                  </label>
                  <select
                    value={cycle}
                    onChange={(e) => setCycle(e.target.value as DealCycle)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm"
                  >
                    <option value="daily">每天都能领</option>
                    <option value="weekly">每周都能领</option>
                    <option value="monthly">每月都能领</option>
                    <option value="once">其他福利（一次性/限时）</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  活动标题 *
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="如：每日签到领免费推理额度"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">
                    折算人民币（¥，选填）
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={valueCny}
                    onChange={(e) => setValueCny(e.target.value)}
                    placeholder="例如：50"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isApiInput}
                      onChange={(e) => setIsApiInput(e.target.checked)}
                      className="rounded accent-teal-600"
                    />
                    可直接当 API 调用
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  可用模型说明
                </label>
                <input
                  value={modelsSummary}
                  onChange={(e) => setModelsSummary(e.target.value)}
                  placeholder="如：DeepSeek-V3、Qwen2.5-7B 等"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  官方领取链接 *
                </label>
                <input
                  required
                  type="url"
                  value={claimUrl}
                  onChange={(e) => setClaimUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  使用条件（逗号分隔）
                </label>
                <input
                  value={reqsText}
                  onChange={(e) => setReqsText(e.target.value)}
                  placeholder="无需绑卡, 国内直连, 要实名"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  领取步骤 / 避坑提醒
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="简要写清领取路径和注意事项..."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-semibold text-sm cursor-pointer"
              >
                提交羊毛提报
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
