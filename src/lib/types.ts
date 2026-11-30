export type SignalType =
  | "model_release"
  | "open_source"
  | "free_perk"
  | "tool"
  | "paper"
  | "news";

export interface NewsItem {
  id: string;
  source_url: string;
  source_name: string;
  title: string;
  title_zh?: string | null;
  summary_zh?: string | null;
  signal_type: SignalType;
  tags: string[];
  published_at: string;
  fetched_at?: string;
  upvotes: number;
  is_featured: boolean;
}

export type DealCycle = "once" | "daily" | "weekly" | "monthly";
export type DealStatus = "approved" | "pending" | "expired";

export interface TokenDeal {
  id: string;
  provider: string;
  short_name: string;
  badge_color: string;
  title: string;
  quota_text: string;
  display_value: string; // 如 "≈¥14" / "≈¥100" / "每日免费"
  estimated_value_cny?: number | null;
  estimated_value_usd?: number | null;
  is_api: boolean;
  model_scope: "all" | "partial";
  models_summary: string;
  requirements: string[];
  cycle: DealCycle;
  cta_type: "claim" | "use";
  expires_in_days?: number | null;
  expire_date_text?: string | null;
  claim_url: string;
  claim_steps: string;
  description: string;
  valid_votes: number;
  expired_votes: number;
  status: DealStatus;
  verified_at: string;
}

export type ResetEventType =
  | "quota_reset"
  | "card_grant"
  | "estimated_reset"
  | "estimated_card";

export interface ResetSourcePost {
  author_name: string;
  author_handle: string;
  author_initial: string;
  post_tag: string; // 如 "确认发卡原帖" / "确认完成原帖" / "预告原帖"
  summary_zh: string;
  original_en: string;
  posted_at_bjt: string; // 如 "11/26 15:26"
  post_url: string;
}

export interface ResetCalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD (北京时间)
  type: ResetEventType;
  label: string; // 日历格内胶囊标签，如 "额度重置" / "发重置卡" / "推算发卡"
  title: string; // 详情标题，如 "重置卡发放" / "全员额度重置"
  confirmed_by: string; // 如 "Tibo 已确认" / "社区推算"
  scope: string; // 适用范围
  time_note: string; // 确认帖时间说明
  primary_post: ResetSourcePost;
  related_posts?: ResetSourcePost[];
}

export interface ResetMonitor {
  id: string;
  slug: string;
  product_name: string;
  short_tab: string;
  vendor: string;
  monitor_subtitle: string;
  supports_reset_card: boolean;
  status_banner_text: string; // 如 "暂无新的待生效预告"
  latest_headline: string; // 如 "上一次重置卡发放：11月26日确认"
  plan_scope: string;
  disclaimer: string;
  featured_post: ResetSourcePost;
  kpi: {
    resets_90d: number;
    cards_90d?: number | null;
    typical_interval: string;
    last_reset_date: string;
  };
  events: ResetCalendarEvent[];
  next_reset_at?: string | null;
  status: "normal" | "delayed" | "changed";
  official_url?: string | null;
  confirm_ok_count: number;
  confirm_delay_count: number;
  updated_at: string;
}

export type CommunityNode = "deals" | "resets" | "tools" | "feedback";

export interface CommunityComment {
  id: string;
  post_id: string;
  author_name: string;
  author_id?: string | null;
  content: string;
  created_at: string;
}

export interface CommunityPost {
  id: string;
  author_name: string;
  author_id?: string | null;
  node: CommunityNode;
  title: string;
  content: string;
  related_news_id?: string | null;
  related_deal_id?: string | null;
  likes_count: number;
  comments_count: number;
  is_pinned: boolean;
  created_at: string;
  comments?: CommunityComment[];
}

export interface AppUser {
  id: string;
  username: string;
  email?: string;
  role: "user" | "admin";
  isLocalDemo?: boolean;
}
