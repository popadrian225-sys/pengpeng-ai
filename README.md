# 砰砰AI（PengPeng AI）

零成本（\$0/月）轻量级 AI 垂直工作台与社区，聚焦四大核心功能：
1. **AI 资讯实时更新**：GitHub Actions 每小时自动抓取免费信源 + 硅基流动/DeepSeek/Gemini 自动中文摘要。
2. **Token 羊毛与个人卡册**：免费额度汇总、免绑卡筛选、已领打卡、众包实测有效/失效投票、用户爆料。
3. **主流模型重置监控**：Claude / Codex / Antigravity / Grok / Cursor 北京时间倒计时、重置规则与社区实测反馈。
4. **轻量交流社区**：类 V2EX 极简节点讨论、Markdown 发帖与评论、点赞与管理员审核。

---

## 本地启动（开箱即用，无需配置密钥）

```bash
npm install
npm run dev
```

打开浏览器访问 `http://localhost:3000`。未配置 Supabase 环境变量时，自动启用**本地体验模式**（所有打卡、发帖、评论、投票均持久化在浏览器本地）。

测试实时抓新闻脚本（预览模式，不写库）：
```bash
node scripts/fetch-news.mjs --dry-run
```

---

## 5 分钟 \$0/月 免费部署上线指南

### 1. 创建免费 Supabase 数据库
1. 用 GitHub 登录 [Supabase](https://supabase.com/)，新建一个免费项目。
2. 进入左侧 **SQL Editor**，把本仓库 `supabase/schema.sql` 全部内容粘贴进去点击 **Run**，一键建表并开启安全策略。
3. 在 **Project Settings → API** 中复制：
   - `Project URL` → 对应 `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public key` → 对应 `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role key` → 对应 `SUPABASE_SERVICE_ROLE_KEY`（**只填在 GitHub Secrets，切勿暴露给前端**）
4. （可选）在 **Authentication → Providers** 开启 GitHub 或 Google 登录。

### 2. 免费部署网站（Vercel 或 Cloudflare Pages）
1. 将本项目推送到你的 GitHub 仓库。
2. 登录 [Vercel](https://vercel.com/) 或 [Cloudflare Pages](https://pages.cloudflare.com/) 导入该仓库。
3. 在部署平台的环境变量里填入 `NEXT_PUBLIC_SUPABASE_URL` 和 `NEXT_PUBLIC_SUPABASE_ANON_KEY`，点击 Deploy 即可公网访问。

### 3. 开启每小时全自动抓取（GitHub Actions）
1. 打开你的 GitHub 仓库 → **Settings → Secrets and variables → Actions**。
2. 添加以下 Secrets：
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `LLM_BASE_URL`（例如硅基流动填 `https://api.siliconflow.cn/v1`，DeepSeek 填 `https://api.deepseek.com/v1`）
   - `LLM_API_KEY`（填入你的硅基流动或 DeepSeek Key）
   - `LLM_MODEL`（例如硅基流动免费模型填 `Qwen/Qwen2.5-7B-Instruct`）
3. 进入仓库的 **Actions** 页签，点击 **Fetch AI News Hourly → Run workflow** 即可立即触发首次抓取，此后每小时自动运行！
