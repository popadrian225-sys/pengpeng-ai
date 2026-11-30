#!/usr/bin/env node
/**
 * 砰砰AI — 零成本定时抓取 & 免费 LLM 摘要脚本
 *
 * 运行方式：
 *   node scripts/fetch-news.mjs            # 抓取并写入 Supabase（若已配置）
 *   node scripts/fetch-news.mjs --dry-run  # 仅在终端预览，不写库
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sourcesPath = path.join(__dirname, "sources.json");
const isDryRun = process.argv.includes("--dry-run");

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const LLM_BASE_URL = (
  process.env.LLM_BASE_URL || "https://api.siliconflow.cn/v1"
).replace(/\/+$/, "");
const LLM_API_KEY = process.env.LLM_API_KEY || "";
const LLM_MODEL = process.env.LLM_MODEL || "Qwen/Qwen2.5-7B-Instruct";

const MAX_ITEMS_PER_SOURCE = 3;
const MAX_TOTAL_ENRICH = 30;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function decodeEntities(str) {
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

function extractTag(block, tag) {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = block.match(re);
  return m ? decodeEntities(m[1]) : "";
}

function extractAtomLink(block) {
  const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i);
  if (hrefMatch) return hrefMatch[1].trim();
  return extractTag(block, "link");
}

function parseFeedXml(xml, source) {
  const items = [];
  const itemMatches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  const entryMatches = xml.match(/<entry[\s\S]*?<\/entry>/gi) || [];
  const blocks = itemMatches.length > 0 ? itemMatches : entryMatches;

  for (const block of blocks.slice(0, MAX_ITEMS_PER_SOURCE)) {
    const title = extractTag(block, "title");
    const url = extractAtomLink(block);
    const pubDateRaw =
      extractTag(block, "pubDate") ||
      extractTag(block, "published") ||
      extractTag(block, "updated");
    const desc =
      extractTag(block, "description") || extractTag(block, "summary");

    if (!title || !url || !url.startsWith("http")) continue;

    let publishedAt = new Date().toISOString();
    if (pubDateRaw) {
      const parsed = new Date(pubDateRaw);
      if (!Number.isNaN(parsed.getTime())) {
        publishedAt = parsed.toISOString();
      }
    }

    items.push({
      source_url: url,
      source_name: source.name,
      title,
      raw_desc: desc.slice(0, 600),
      defaultSignal: source.defaultSignal || "news",
      lang: source.lang || "en",
      published_at: publishedAt,
    });
  }
  return items;
}

async function enrichWithLLM(item) {
  if (!LLM_API_KEY) {
    return {
      title_zh: item.lang === "zh" ? item.title : null,
      summary_zh: item.raw_desc ? item.raw_desc.slice(0, 140) : null,
      signal_type: item.defaultSignal,
      tags: [item.source_name.split(" ")[0]],
      is_featured: false,
    };
  }

  const prompt = `你是 AI 资讯编辑。请根据下面这篇资讯的标题和摘要片段，输出严格 JSON（不要输出 Markdown 代码块）：
{
  "title_zh": "自然简洁的中文标题（不超过36字，不夸大）",
  "summary_zh": "一句话中文核心看点（不超过90字，只基于给定信息，禁止编造数字）",
  "signal_type": "从 model_release | open_source | free_perk | tool | paper | news 中选一个",
  "tags": ["2到3个简短中文或英文标签"],
  "is_featured": true或false（仅当是重要模型发布、重磅开源或免费额度福利时为true）
}

信源：${item.source_name}
原标题：${item.title}
摘要片段：${item.raw_desc || "无"}`;

  try {
    const res = await fetch(`${LLM_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: LLM_MODEL,
        temperature: 0.2,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    const text = data.choices?.[0]?.message?.content?.trim() || "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in LLM output");
    const parsed = JSON.parse(jsonMatch[0]);

    const allowedSignals = new Set([
      "model_release",
      "open_source",
      "free_perk",
      "tool",
      "paper",
      "news",
    ]);

    return {
      title_zh: typeof parsed.title_zh === "string" ? parsed.title_zh : null,
      summary_zh:
        typeof parsed.summary_zh === "string" ? parsed.summary_zh : null,
      signal_type: allowedSignals.has(parsed.signal_type)
        ? parsed.signal_type
        : item.defaultSignal,
      tags: Array.isArray(parsed.tags)
        ? parsed.tags.slice(0, 3).map(String)
        : [item.source_name.split(" ")[0]],
      is_featured: Boolean(parsed.is_featured),
    };
  } catch (err) {
    console.warn(`  [LLM 降级] ${item.title.slice(0, 40)} -> ${err.message}`);
    return {
      title_zh: item.lang === "zh" ? item.title : null,
      summary_zh: item.raw_desc ? item.raw_desc.slice(0, 140) : null,
      signal_type: item.defaultSignal,
      tags: [item.source_name.split(" ")[0]],
      is_featured: false,
    };
  }
}

async function upsertToSupabase(rows) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    console.log(
      "\n未检测到 SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY，跳过写入数据库。"
    );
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
    const errText = await res.text();
    throw new Error(`Supabase upsert 失败 (${res.status}): ${errText}`);
  }
  console.log(`\n成功向 Supabase 同步 ${rows.length} 条资讯（已自动去重）。`);
}

async function main() {
  const sources = JSON.parse(fs.readFileSync(sourcesPath, "utf8"));
  console.log(`开始抓取 ${sources.length} 个免费信源...`);

  const collected = [];
  const seenUrls = new Set();

  for (const source of sources) {
    try {
      const res = await fetch(source.url, {
        headers: { "User-Agent": "AIPulseHubBot/1.0 (+https://github.com)" },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      const parsed = parseFeedXml(xml, source);
      let added = 0;
      for (const item of parsed) {
        if (!seenUrls.has(item.source_url)) {
          seenUrls.add(item.source_url);
          collected.push(item);
          added++;
        }
      }
      console.log(`  [OK] ${source.name}: 获取 ${added} 条`);
    } catch (err) {
      console.warn(`  [跳过] ${source.name}: ${err.message}`);
    }
  }

  const batch = collected.slice(0, MAX_TOTAL_ENRICH);
  console.log(
    `\n共收集 ${collected.length} 条，本次处理前 ${batch.length} 条（LLM: ${
      LLM_API_KEY ? LLM_MODEL : "未配置 Key，使用原文降级模式"
    }）...`
  );

  const rows = [];
  for (const item of batch) {
    const ai = await enrichWithLLM(item);
    rows.push({
      source_url: item.source_url,
      source_name: item.source_name,
      title: item.title,
      title_zh: ai.title_zh,
      summary_zh: ai.summary_zh,
      signal_type: ai.signal_type,
      tags: ai.tags,
      published_at: item.published_at,
      is_featured: ai.is_featured,
      status: "published",
    });
    if (LLM_API_KEY) await sleep(1200);
  }

  if (isDryRun) {
    console.log("\n=== Dry Run 预览（前 3 条）===");
    console.log(JSON.stringify(rows.slice(0, 3), null, 2));
    return;
  }

  await upsertToSupabase(rows);
}

main().catch((err) => {
  console.error("执行异常:", err);
  process.exit(1);
});
