#!/usr/bin/env node
/**
 * 砰砰AI — 合法一手官方状态页自动监控脚本
 * 直接读取 OpenAI / Anthropic / Google 官方公开 Status RSS，
 * 筛出与额度、限流、配额、容量相关的真实公告，写入 Supabase news_items（标记为重置/状态快讯）。
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const STATUS_FEEDS = [
  { name: "OpenAI Status", url: "https://status.openai.com/history.rss", vendor: "OpenAI" },
  { name: "Anthropic Status", url: "https://status.anthropic.com/history.rss", vendor: "Anthropic" },
];

const KEYWORDS = /quota|reset|rate.?limit|usage|capacity|elevated|codex|claude/i;

function decode(str) {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&amp;/g, "&")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extract(block, tag) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return m ? decode(m[1]) : "";
}

async function main() {
  console.log("开始检查官方 Status RSS...");
  const rows = [];

  for (const feed of STATUS_FEEDS) {
    try {
      const res = await fetch(feed.url, {
        headers: { "User-Agent": "PengPengAIBot/1.0" },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      const items = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
      let matched = 0;

      for (const block of items.slice(0, 6)) {
        const title = extract(block, "title");
        const link = extract(block, "link");
        const desc = extract(block, "description");
        const pubRaw = extract(block, "pubDate");
        if (!title || !link || !KEYWORDS.test(`${title} ${desc}`)) continue;

        const pubDateObj = pubRaw && !Number.isNaN(new Date(pubRaw).getTime())
          ? new Date(pubRaw)
          : new Date();
        // 仅收录近 24 小时内的最新官方状态，避免历史旧故障混入首页
        if (Date.now() - pubDateObj.getTime() > 24 * 3600 * 1000) continue;
        const pubDate = pubDateObj.toISOString();

        rows.push({
          source_url: link,
          source_name: feed.name,
          title,
          title_zh: `[官方状态] ${feed.vendor}: ${title.slice(0, 48)}`,
          summary_zh: desc.slice(0, 120) || `${feed.vendor} 官方状态页发布了与限流/服务状态相关的公告，点击原文查看详情。`,
          signal_type: "tool",
          tags: [feed.vendor, "官方状态"],
          published_at: pubDate,
          is_featured: false,
          status: "published",
        });
        matched++;
      }
      console.log(`  [OK] ${feed.name}: 匹配 ${matched} 条状态公告`);
    } catch (err) {
      console.warn(`  [跳过] ${feed.name}: ${err.message}`);
    }
  }

  if (rows.length === 0 || !SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    console.log("无需写入或未配置 Supabase，结束。");
    return;
  }

  const endpoint = `${SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/news_items?on_conflict=source_url`;
  const headers = {
    "Content-Type": "application/json",
    apikey: SUPABASE_SERVICE_KEY,
    Prefer: "resolution=ignore-duplicates,return=minimal",
  };
  if (!SUPABASE_SERVICE_KEY.startsWith("sb_secret_")) {
    headers.Authorization = `Bearer ${SUPABASE_SERVICE_KEY}`;
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify(rows),
  });
  if (!res.ok) {
    throw new Error(`Supabase 写入失败 (${res.status}): ${await res.text()}`);
  }
  console.log(`已同步 ${rows.length} 条官方状态公告。`);
}

main().catch((err) => {
  console.error("Status 监控异常:", err);
  process.exit(1);
});
