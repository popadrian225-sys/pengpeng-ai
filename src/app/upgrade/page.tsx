"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Crown,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

interface UpgradePlan {
  id: string;
  vendor: string;
  name: string;
  tag: string;
  tagClass: string;
  priceCny: number;
  unit: string;
  highlights: string[];
  note: string;
}

const PLANS: UpgradePlan[] = [
  {
    id: "codex-plus",
    vendor: "OpenAI",
    name: "Codex / ChatGPT Plus",
    tag: "最热门",
    tagClass: "bg-[#FFC247]/30 text-amber-900 dark:text-amber-300",
    priceCny: 145,
    unit: "月",
    highlights: [
      "解锁 ChatGPT 旗舰模型与 Codex CLI / 云端编程配额",
      "支持图像生成、深度研究与更高对话并发额度",
      "协助个人号正规升级，省去海外卡门槛",
    ],
    note: "支持月付协助，具体以微信实时汇率报价为准",
  },
  {
    id: "gemini-pro",
    vendor: "Google",
    name: "Gemini Pro（含 Antigravity）",
    tag: "高性价比",
    tagClass: "bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
    priceCny: 160,
    unit: "月",
    highlights: [
      "畅享 Gemini 旗舰模型与 Google AI Pro 高配额",
      "适配 Antigravity 编程工作台更高刷新额度",
      "适合高频写作、长文档分析与全栈开发用户",
    ],
    note: "支持月付协助，具体以微信实时汇率报价为准",
  },
  {
    id: "claude-pro",
    vendor: "Anthropic",
    name: "Claude Pro",
    tag: "编程主力",
    tagClass: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
    priceCny: 380,
    unit: "月",
    highlights: [
      "解锁 Claude 旗舰模型与 Claude Code 编程额度",
      "代码生成、长上下文理解与中文文风表现顶尖",
      "附带防风控与日常省额度使用建议",
    ],
    note: "Claude 风控较严，下单前微信先确认账号环境",
  },
  {
    id: "grok-plus",
    vendor: "xAI",
    name: "Grok Plus",
    tag: "入门轻享",
    tagClass: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    priceCny: 100,
    unit: "月",
    highlights: [
      "解锁更高 2 小时滚动对话次数与 Think / DeepSearch",
      "实时检索 X（Twitter）一手资讯与海外热点",
      "价格亲民，适合日常信息检索与辅助创作",
    ],
    note: "支持月付协助，具体以微信实时汇率报价为准",
  },
];

export default function UpgradePage() {
  const [selectedId, setSelectedId] = useState<string>(PLANS[0].id);
  const selectedPlan = PLANS.find((p) => p.id === selectedId) || PLANS[0];

  return (
    <div className="space-y-8">
      {/* 页头 */}
      <section className="rounded-[24px] bg-[var(--bg-card)] p-6 sm:p-7">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF4D6] dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-xs font-semibold">
            <Crown className="w-3.5 h-3.5" />
            站长亲自对接 · 透明参考价
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            主流 AI 会员升级协助
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            解决没有海外信用卡、支付受限等升级难题。下方价格为当前月度参考价，可能随汇率小幅浮动，均以微信实时沟通报价为准；本站不设在线收款，所有协助均通过右侧站长唯一微信对接。
          </p>
        </div>
      </section>

      {/* 主体：左 8 列产品参考卡 + 右 4 列站长微信吸顶卡 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* 左侧产品网格 + 流程说明 */}
        <div className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PLANS.map((plan) => {
              const active = plan.id === selectedId;
              return (
                <div
                  key={plan.id}
                  onClick={() => setSelectedId(plan.id)}
                  className={`rounded-[24px] p-5 flex flex-col justify-between gap-4 transition-all cursor-pointer border-2 ${
                    active
                      ? "bg-[var(--bg-surface)] border-zinc-900 dark:border-zinc-100 shadow-sm"
                      : "bg-[var(--bg-card)] border-transparent hover:bg-[var(--bg-subtle)]/80"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-muted)]">
                        {plan.vendor}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${plan.tagClass}`}
                      >
                        {plan.tag}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-lg font-black tracking-tight">
                        {plan.name}
                      </h2>
                      <div className="mt-2 flex items-baseline gap-1">
                        <span className="text-xs text-[var(--text-muted)]">
                          参考
                        </span>
                        <span className="text-3xl font-black text-teal-700 dark:text-teal-400 tracking-tight">
                          ¥{plan.priceCny}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">
                          / {plan.unit}
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-2 pt-1">
                      {plan.highlights.map((h) => (
                        <li
                          key={h}
                          className="flex items-start gap-2 text-xs text-[var(--text-secondary)] leading-relaxed"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-[var(--border-color)]/80 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {plan.note}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${
                        active
                          ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                          : "bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {active ? "已选咨询" : "咨询此项"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 极简 3 步流程说明 */}
          <div className="rounded-[24px] bg-[var(--bg-card)] p-6 space-y-4">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              升级协助流程（3 步搞定）
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-2xl bg-[var(--bg-surface)] p-4 space-y-1">
                <div className="font-black text-teal-700 dark:text-teal-400">
                  01 · 扫码添加微信
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  扫描右侧二维码添加「砰砰 ai 观察」，备注「砰砰AI」优先通过。
                </p>
              </div>
              <div className="rounded-2xl bg-[var(--bg-surface)] p-4 space-y-1">
                <div className="font-black text-teal-700 dark:text-teal-400">
                  02 · 确认套餐与报价
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  告知需要的产品与周期，确认当日实时价格与账号环境要求。
                </p>
              </div>
              <div className="rounded-2xl bg-[var(--bg-surface)] p-4 space-y-1">
                <div className="font-black text-teal-700 dark:text-teal-400">
                  03 · 协助开通验收
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  完成订阅开通后当场核验会员状态与配额到账，省心省力。
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧：站长专属微信二维码吸顶卡片 */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="rounded-[24px] bg-[var(--bg-card)] p-6 space-y-4 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-xs font-semibold">
              <MessageCircle className="w-3.5 h-3.5" />
              扫码联系站长微信
            </div>

            <div className="rounded-2xl bg-[var(--bg-surface)] p-3 text-left text-xs">
              <div className="text-[11px] text-[var(--text-muted)]">
                当前选中咨询：
              </div>
              <div className="font-bold text-sm mt-0.5 flex items-center justify-between">
                <span>{selectedPlan.name}</span>
                <span className="text-teal-700 dark:text-teal-400">
                  参考 ¥{selectedPlan.priceCny}/{selectedPlan.unit}
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-3 inline-block shadow-xs border border-zinc-200/70">
              <img
                src="/wechat-qr.jpg"
                alt="砰砰 ai 观察 微信二维码"
                className="w-56 h-auto rounded-xl mx-auto"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-bold">微信昵称：砰砰 ai 观察</p>
              <p className="text-xs text-[var(--text-secondary)]">
                添加好友请备注：<strong>砰砰AI + {selectedPlan.name.split(" ")[0]}</strong>
              </p>
            </div>

            <div className="pt-3 border-t border-[var(--border-color)] flex items-start gap-2 text-left text-[11px] text-[var(--text-muted)] leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
              <span>
                安全提示：此二维码为「砰砰AI」站长唯一对接微信，本站不提供任何站内支付链接，请勿轻信陌生人私信转账。
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
