import { NextRequest, NextResponse } from "next/server";

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(
  /\/+$/,
  ""
);
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const INGEST_SECRET = process.env.INGEST_SECRET || "";
const LLM_BASE_URL = (
  process.env.LLM_BASE_URL || "https://api.siliconflow.cn/v1"
).replace(/\/+$/, "");
const LLM_API_KEY = process.env.LLM_API_KEY || "";
const LLM_MODEL = process.env.LLM_MODEL || "Qwen/Qwen2.5-7B-Instruct";

async function enrichGithubForNormalUsers(content: string): Promise<string> {
  if (!LLM_API_KEY || /##\s+对普通人有什么用/.test(content)) return content;

  const lines = content.split(/\r?\n/);
  const repos: Array<{ rank: number; repo: string; desc: string }> = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|") || !trimmed.endsWith("|")) continue;
    const cols = trimmed.slice(1, -1).split("|").map((c) => c.trim());
    const rank = Number(cols[0]);
    if (cols.length >= 4 && Number.isInteger(rank) && rank > 0) {
      repos.push({ rank, repo: cols[1].replace(/[`*]/g, "").trim(), desc: cols[3] });
    }
  }
  if (repos.length === 0) return content;

  try {
    const prompt = `你是面向普通小白用户的科技翻译官。下面是一期 GitHub 热门项目榜单，请你用最接地气的大白话，为每个项目写一句「对普通人有什么帮助」（不超过45字，直接说普通人能拿它干嘛、省什么钱/时间；如果纯属程序员/极客玩具，就直白说「普通人暂时用不上，主要给程序员/发烧友折腾」）。
严格按下面格式输出（不要输出多余废话）：
1. owner/repo：大白话解释
2. owner/repo：大白话解释

原始榜单内容片段：
${content.slice(0, 4500)}`;

    const res = await fetch(`${LLM_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: LLM_MODEL,
        temperature: 0.3,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) return content;
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content?.trim() || "";
    if (!text) return content;
    return `${content.trim()}\n\n## 对普通人有什么用\n${text}\n`;
  } catch {
    return content;
  }
}

function getBeijingToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function normalizeType(raw: unknown): "daily_report" | "github_hot" | null {
  const s = String(raw || "")
    .trim()
    .toLowerCase();
  if (["daily_report", "daily", "ai_daily", "report"].includes(s)) {
    return "daily_report";
  }
  if (["github_hot", "github", "github_stars", "github_trending"].includes(s)) {
    return "github_hot";
  }
  return null;
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: "/api/ingest",
    accepts: {
      method: "POST",
      auth: "Authorization: Bearer <INGEST_SECRET> 或 X-Api-Key: <INGEST_SECRET>",
      body: {
        type: "daily_report | github_hot",
        date: "YYYY-MM-DD (可选，默认今天北京时间)",
        title: "标题（必填）",
        summary: "一句话导语（可选）",
        content: "Markdown 正文（必填）",
      },
    },
  });
}

export async function POST(req: NextRequest) {
  if (!INGEST_SECRET) {
    return NextResponse.json(
      { ok: false, error: "服务端尚未配置 INGEST_SECRET 环境变量" },
      { status: 500 }
    );
  }
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    return NextResponse.json(
      { ok: false, error: "服务端尚未配置 Supabase Service Key" },
      { status: 500 }
    );
  }

  // 同时支持 Authorization: Bearer xxx 和 X-Api-Key: xxx
  const authHeader = req.headers.get("authorization") || "";
  const apiKeyHeader = req.headers.get("x-api-key") || "";
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const providedToken = bearerToken || apiKeyHeader.trim();

  if (!providedToken || providedToken !== INGEST_SECRET) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized: 密钥无效或缺失" },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "请求体必须是合法 JSON" },
      { status: 400 }
    );
  }

  const type = normalizeType(body.type);
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  const rawDate =
    typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date.trim())
      ? body.date.trim()
      : getBeijingToday();

  if (!type) {
    return NextResponse.json(
      {
        ok: false,
        error: "字段 type 必须为 daily_report（AI日报）或 github_hot（GitHub高星榜）",
      },
      { status: 400 }
    );
  }
  if (!title || !content) {
    return NextResponse.json(
      { ok: false, error: "字段 title 和 content 不能为空" },
      { status: 400 }
    );
  }

  const summary =
    typeof body.summary === "string" && body.summary.trim()
      ? body.summary.trim()
      : content
          .replace(/[#>*`\[\]()_-]/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 100);

  const finalContent =
    type === "github_hot"
      ? await enrichGithubForNormalUsers(content)
      : content;

  const payload = {
    type,
    report_date: rawDate,
    title,
    summary,
    content: finalContent,
    updated_at: new Date().toISOString(),
  };

  const endpoint = `${SUPABASE_URL}/rest/v1/daily_digests?on_conflict=type,report_date`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: SUPABASE_SERVICE_KEY,
    Prefer: "resolution=merge-duplicates,return=representation",
  };
  if (!SUPABASE_SERVICE_KEY.startsWith("sb_secret_")) {
    headers.Authorization = `Bearer ${SUPABASE_SERVICE_KEY}`;
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    return NextResponse.json(
      { ok: false, error: `写入数据库失败 (${res.status}): ${errText}` },
      { status: 500 }
    );
  }

  const saved = await res.json();
  return NextResponse.json({
    ok: true,
    message: "推送成功，已上线至砰砰AI每日精选",
    record: Array.isArray(saved) ? saved[0] : saved,
    url: `https://pengpengai.vercel.app/digests?type=${type}`,
  });
}
