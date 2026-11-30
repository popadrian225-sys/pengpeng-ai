# AI 脉搏（AI Pulse Hub）— 零成本轻量化架构设计 v1.0

## 1. 产品定位与核心目标

面向 AI 开发者与重度用户的**零成本（$0/月）轻量化工作台与社区**，聚焦 4 个高频刚需模块：

1. **AI 资讯实时更新**：每 30–60 分钟自动抓取 20+ 高信噪比免费信源（官方博客、GitHub、HuggingFace、HN、科技 RSS），由免费/低成本 LLM 自动生成中文标题、一句话看点与信号标签；支持原文直达与站内评论讨论。
2. **Token 羊毛与个人卡册**：汇总可免费领取的 AI API / 算力 / 工具额度，标注门槛（免绑卡 / 需手机号 / 需教育邮箱）、周期（一次性 / 每日 / 每月）、折算价值与核验状态；支持用户“已领打卡”、周期到期提醒、众包“实测有效/已失效”投票与“爆料新羊毛”。
3. **主流模型重置监控**：追踪 Claude、Codex、Antigravity、Grok、Cursor、Gemini 等主流工具/模型的额度重置规则，提供北京时间实时倒计时、重置机制说明（固定刷新 / 滚动窗口）、官方公告时间线及用户实时状态反馈。
4. **轻量交流社区**：类 V2EX / Linux.do 极简高密度信息流，设 4 个核心节点（`羊毛爆料`、`重置/封号交流`、`AI 工具讨论`、`站务反馈`），支持 Markdown 发帖、评论、点赞与管理员极简审核。

---

## 2. 零成本技术栈（$0/月）

| 层级 | 选型 | 免费额度与说明 |
| :--- | :--- | :--- |
| **前端与服务端** | Next.js (App Router) + TypeScript + Tailwind CSS | 部署在 **Vercel Hobby** 或 **Cloudflare Pages**（$0/月） |
| **数据库与认证** | **Supabase** (PostgreSQL + Auth + RLS) | 500MB 存储 + 50,000 MAU + GitHub/Google/邮箱登录（定时抓取天然防休眠） |
| **定时采集引擎** | **GitHub Actions Cron** | 公开仓库无限免费，私有仓库 2,000 分钟/月 |
| **AI 摘要引擎** | OpenAI 兼容协议（默认支持 **硅基流动免费模型** / DeepSeek / Gemini） | 仅后台抓取时调用，前台零消耗；未配置 Key 时自动降级保留原文标题 |

---

## 3. 双模式自适应机制（开箱即用 → 一键上云）

- **本地体验模式（Demo / Local Mode）**：未配置 `NEXT_PUBLIC_SUPABASE_URL` 时自动启用。加载真实感种子数据，用户的羊毛打卡、社区发帖、评论、投票与重置反馈均持久化至浏览器 `localStorage`，零配置即可完整体验所有功能。
- **生产云端模式（Supabase Mode）**：配置 `.env.local` 中的 Supabase 环境变量并执行 `supabase/schema.sql` 后自动切换，启用真实多用户登录、云端数据同步与 RLS 安全策略。

---

## 4. 数据库核心表设计（`supabase/schema.sql`）

1. `profiles`：用户资料（绑定 `auth.users`，含 `role: 'user' | 'admin'`）。
2. `news_items`：AI 实时资讯（唯一键 `source_url`，含中文标题、一句话摘要、标签、信源名、发布时间、热度分）。
3. `token_deals`：Token 羊毛库（平台、额度描述、折算价值、门槛标签、周期、官方链接、有效/失效计数、审核状态 `approved | pending`）。
4. `user_deal_claims`：用户个人卡册打卡记录（支持按周期重置状态）。
5. `reset_monitors`：主流模型重置监控（产品名、图标/分类、重置周期类型、基准重置时间/规则、状态指示、官方说明与公告列表）。
6. `community_posts` & `community_comments`：社区帖子与评论（支持绑定 `news_id` / `deal_id` 实现资讯与羊毛下方直接讨论）。

---

## 5. 目录结构规划

```text
├── docs/ARCHITECTURE.md          # 本架构文档
├── supabase/schema.sql           # 一键建表 + RLS 安全策略 + 初始种子数据 SQL
├── scripts/
│   ├── sources.json              # Git 管理的免费信源清单（25+ 高信噪比源）
│   └── fetch-news.mjs            # 定时抓取 + 去重 + 免费 LLM 摘要脚本
├── .github/workflows/
│   └── fetch-news.yml            # GitHub Actions 每小时自动更新任务
└── src/
    ├── app/                      # Next.js App Router 页面与 API
    ├── components/               # 导航栏、资讯卡片、羊毛卡册、倒计时、社区发帖组件
    └── lib/                      # 数据层抽象（Supabase / Local 双模式）、类型与种子数据
```
