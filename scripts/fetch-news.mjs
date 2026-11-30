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
      keep: true,
      title_zh: item.lang === "zh" ? item.title : null,
      summary_zh: item.raw_desc ? item.raw_desc.slice(0, 140) : null,
      signal_type: item.defaultSignal,
      tags: [item.source_name.split(" ")[0]],
      is_featured: false,
    };
  }

  const prompt = `你是「砰砰AI」的资深大众科技编辑，你的读者是普通 AI 爱好者、职场人和想用 AI 提效/省钱的用户（不是底层算法科学家）。
请先判断下面这条资讯是否与 AI 相关且普通人能看懂/关心，然后输出严格 JSON（不要输出 Markdown 代码块）：
{
  "keep": true或false（如果是与AI无关的泛新闻、枯燥的底层代码库小版本发布、纯学术数学公式、冷门企业B端采购，请填 false 丢弃；如果是新模型发布、AI工具上新、免费额度/降价、大厂重要动态、有趣实用的AI玩法，填 true）,
  "title_zh": "用普通人一眼秒懂的大白话写中文标题（不超过32字，避免晦涩英文术语，像发给朋友看的爆款快讯）",
  "summary_zh": "用大白话写清两件事：发生了什么 + 对普通人有什么用/能干嘛（不超过85字，禁止生硬翻译腔，禁止编造没给过的数字）",
  "signal_type": "从 model_release | open_source | free_perk | tool | news 中选一个",
  "tags": ["2到3个通俗中文或常见品牌标签，如 ChatGPT / 免费工具 / AI写作"],
  "is_featured": true或false（仅当是重磅新模型、重磅免费福利或刷屏级大新闻时为 true）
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
        temperature: 0.3,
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
      keep: parsed.keep !== false,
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
      keep: true,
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
  let dropped = 0;
  for (const item of batch) {
    const ai = await enrichWithLLM(item);
    if (ai.keep === false) {
      dropped++;
      console.log(`  [过滤晦涩/无关] ${item.title.slice(0, 48)}`);
      if (LLM_API_KEY) await sleep(900);
      continue;
    }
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
    if (LLM_API_KEY) await sleep(1000);
  }
  console.log(`\n智能筛选完成：保留 ${rows.length} 条通俗易懂资讯，自动过滤 ${dropped} 条晦涩/无关内容。`);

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
