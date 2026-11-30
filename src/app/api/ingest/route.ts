import { NextRequest, NextResponse } from "next/server";

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(
  /\/+$/,
  ""
);
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const INGEST_SECRET = process.env.INGEST_SECRET || "";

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

  const payload = {
    type,
    report_date: rawDate,
    title,
    summary,
    content,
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
