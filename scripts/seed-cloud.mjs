#!/usr/bin/env node
/**
 * 砰砰AI — 一次性云端数据初始化脚本
 * 将精选 Token 羊毛与社区初始讨论帖幂等写入 Supabase（仅当对应表为空时写入，不重复插入）。
 */

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("缺少 NEXT_PUBLIC_SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

function makeHeaders(extra = {}) {
  const h = {
    "Content-Type": "application/json",
    apikey: SERVICE_KEY,
    ...extra,
  };
  if (!SERVICE_KEY.startsWith("sb_secret_")) {
    h.Authorization = `Bearer ${SERVICE_KEY}`;
  }
  return h;
}

async function countRows(table) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=id&limit=1`, {
    headers: makeHeaders(),
  });
  if (!res.ok) throw new Error(`读取 ${table} 失败 (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return data.length;
}

async function insertRows(table, rows) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: "POST",
    headers: makeHeaders({ Prefer: "return=minimal" }),
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`写入 ${table} 失败 (${res.status}): ${await res.text()}`);
}

const INITIAL_DEALS = [
  {
    provider: "Google AI Studio",
    title: "Gemini API 开发者永久免费层（每日刷新）",
    quota_text: "Gemini 2.5 Flash、Flash-Lite 每日免费 RPM/RPD 额度",
    estimated_value_usd: 25,
    requirements: ["谷歌账号", "无需绑卡", "需海外网络"],
    cycle: "daily",
    claim_url: "https://aistudio.google.com/apikey",
    description:
      "1. 用谷歌账号登录 AI Studio；2. 点击 Get API key 一键生成密钥；3. 每日太平洋时间 0 点自动刷新，免绑卡即可调用。",
    valid_votes: 242,
    expired_votes: 7,
    status: "approved",
  },
  {
    provider: "硅基流动 SiliconFlow",
    title: "多款开源模型 API 永久免费 + 新人 ¥14 体验金",
    quota_text: "Qwen2.5-7B / GLM-4-9B 永久免费调用 + 新人赠金",
    estimated_value_usd: 2,
    requirements: ["国内直连", "手机号注册", "无需绑卡"],
    cycle: "daily",
    claim_url: "https://cloud.siliconflow.cn/",
    description:
      "1. 手机号注册登录硅基流动；2. 创建 API Key；3. 选用标注 Free 的开源模型即可零成本无限期调用，完全兼容 OpenAI 协议。",
    valid_votes: 186,
    expired_votes: 4,
    status: "approved",
  },
  {
    provider: "OpenRouter",
    title: "每日免费路由池（:free 后缀模型）",
    quota_text: "每日 50–1000 次免费请求（DeepSeek / Llama / Qwen 等）",
    estimated_value_usd: 9,
    requirements: ["GitHub/邮箱登录", "无需绑卡"],
    cycle: "daily",
    claim_url: "https://openrouter.ai/models?q=free",
    description:
      "1. 登录 OpenRouter 创建 API Key；2. 搜索带 :free 后缀的模型免费调用；3. 免费账号每日 50 次，充值 $10 后免费池升至 1000 次/天。",
    valid_votes: 164,
    expired_votes: 11,
    status: "approved",
  },
  {
    provider: "Groq Cloud",
    title: "Groq LPU 超高速推理免费开发者额度",
    quota_text: "每日 14,400 次请求 / 最高 500K Tokens（含 Whisper）",
    estimated_value_usd: 16,
    requirements: ["GitHub/Google登录", "无需绑卡"],
    cycle: "daily",
    claim_url: "https://console.groq.com/",
    description:
      "1. 用 GitHub/Google 登录 Groq Console；2. 生成 API Key；3. 兼容 OpenAI 协议，推理速度极快。",
    valid_votes: 139,
    expired_votes: 5,
    status: "approved",
  },
  {
    provider: "Cloudflare Workers AI",
    title: "每日免费 10,000 Neurons 推理额度",
    quota_text: "每天免费 1 万 Neurons（对话、向量 Embedding、文生图全可用）",
    estimated_value_usd: 4,
    requirements: ["Cloudflare账号", "无需绑卡"],
    cycle: "daily",
    claim_url: "https://developers.cloudflare.com/workers-ai/",
    description:
      "1. 进入 Cloudflare Dashboard → Workers AI；2. 生成 API Token；3. 每日免费 10,000 Neurons，超额不扣费。",
    valid_votes: 115,
    expired_votes: 3,
    status: "approved",
  },
  {
    provider: "GitHub Models",
    title: "GitHub 账号直享多厂商旗舰模型试炼场",
    quota_text: "按账号等级刷新免费 Token 配额（GPT / DeepSeek / Llama）",
    estimated_value_usd: 12,
    requirements: ["GitHub账号", "无需绑卡"],
    cycle: "weekly",
    claim_url: "https://github.com/marketplace/models",
    description:
      "直接使用 GitHub PAT 令牌调用多厂商托管推理接口，零门槛横向对比主流模型。",
    valid_votes: 98,
    expired_votes: 9,
    status: "approved",
  },
  {
    provider: "智谱开放平台 BigModel",
    title: "GLM-4-Flash 长期免费 + 实名领百万级新人资源包",
    quota_text: "GLM-4-Flash 永久免费 + 新人 500 万 Token 资源包",
    estimated_value_usd: 7,
    requirements: ["国内直连", "要实名", "无需绑卡"],
    cycle: "monthly",
    claim_url: "https://open.bigmodel.cn/",
    description:
      "实名认证后自动到账百万级免费 Token，GLM-4-Flash 轻量模型长期免费调用。",
    valid_votes: 132,
    expired_votes: 6,
    status: "approved",
  },
  {
    provider: "火山方舟 Ark",
    title: "豆包 / DeepSeek 各模型 50 万免费体验 Token",
    quota_text: "每个接入模型独立赠送 50 万免费推理 Token",
    estimated_value_usd: 16,
    requirements: ["国内直连", "要实名", "无需绑卡"],
    cycle: "once",
    claim_url: "https://console.volcengine.com/ark",
    description:
      "实名开通火山方舟后，在模型广场创建接入点，记得打开「仅使用免费额度」防扣费。",
    valid_votes: 147,
    expired_votes: 5,
    status: "approved",
  },
  {
    provider: "Trae / AI IDE 福利",
    title: "主流 AI IDE 免费旗舰编程模型与 Pro 试用",
    quota_text: "站内内置旗舰编程模型限免使用（限产品内使用）",
    estimated_value_usd: 20,
    requirements: ["限产品内使用", "仅电脑端", "无需绑卡"],
    cycle: "once",
    claim_url: "https://www.trae.ai/",
    description:
      "下载桌面端 AI 编程 IDE 注册即可免费体验旗舰编程模型，不支持导出外部 API。",
    valid_votes: 89,
    expired_votes: 12,
    status: "approved",
  },
];

const INITIAL_POSTS = [
  {
    author_name: "砰砰站长",
    node: "feedback",
    title: "欢迎来到 砰砰AI 社区！推荐新信源、爆料新羊毛或反馈重置欢迎留言",
    content:
      "砰砰AI 主打高信噪比的 AI 实时中文快讯、免费 Token 羊毛卡册、主流模型重置监控与极简交流社区。点击首页任意一条资讯的「讨论」按钮，也可以直接在这里发起话题交流！",
    likes_count: 18,
    comments_count: 0,
    is_pinned: true,
    status: "published",
  },
  {
    author_name: "羊毛捕手阿杰",
    node: "deals",
    title: "实测有效：硅基流动 + Gemini Flash 免费层双组合，个人项目一分钱不花",
    content:
      "最近用硅基流动的免费 Qwen2.5-7B 跑中文摘要，复杂长文走 Google AI Studio 免费层 Gemini Flash。跑了两周稳定零报错，账单显示 $0.00。记得定时任务加 1.2 秒请求间隔防 429 限流！",
    likes_count: 26,
    comments_count: 0,
    is_pinned: false,
    status: "published",
  },
];

async function main() {
  const dealCount = await countRows("token_deals");
  if (dealCount === 0) {
    await insertRows("token_deals", INITIAL_DEALS);
    console.log(`已写入 ${INITIAL_DEALS.length} 条精选 Token 羊毛到云端 token_deals 表。`);
  } else {
    console.log("token_deals 表已有数据，跳过初始化。");
  }

  const postCount = await countRows("community_posts");
  if (postCount === 0) {
    await insertRows("community_posts", INITIAL_POSTS);
    console.log(`已写入 ${INITIAL_POSTS.length} 条初始帖子到云端 community_posts 表。`);
  } else {
    console.log("community_posts 表已有数据，跳过初始化。");
  }
}

main().catch((err) => {
  console.error("初始化失败:", err);
  process.exit(1);
});
