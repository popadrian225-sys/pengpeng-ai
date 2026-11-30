"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { SEED_DEALS, SEED_NEWS, SEED_POSTS, SEED_RESETS } from "./seed-data";
import { getSupabaseClient, isSupabaseConfigured } from "./supabase";
import type {
  AppUser,
  CommunityComment,
  CommunityNode,
  CommunityPost,
  DealCycle,
  NewsItem,
  ResetMonitor,
  TokenDeal,
} from "./types";

const LS_KEYS = {
  CLAIMED_DEALS: "aipulse_claimed_deals_v2",
  LOCAL_DEALS: "aipulse_local_deals_v2",
  LOCAL_POSTS: "aipulse_local_posts_v2",
  LOCAL_RESETS: "aipulse_local_resets_v3",
  LOCAL_USER: "aipulse_local_user_v1",
  LIKED_POSTS: "aipulse_liked_posts_v1",
  UPVOTED_NEWS: "aipulse_upvoted_news_v1",
  THEME: "aipulse_theme_v2",
};

interface AppStoreContextValue {
  mode: "supabase" | "local";
  loading: boolean;
  theme: "dark" | "light";
  toggleTheme: () => void;
  user: AppUser | null;
  loginDemoUser: (username: string) => void;
  loginWithOAuth: (provider: "github" | "google") => Promise<void>;
  loginWithEmailOtp: (email: string) => Promise<{ ok: boolean; message: string }>;
  logout: () => Promise<void>;

  news: NewsItem[];
  upvotedNewsIds: string[];
  toggleUpvoteNews: (newsId: string) => void;

  deals: TokenDeal[];
  claimedDealMap: Record<string, string>; // dealId -> ISO timestamp
  toggleClaimDeal: (dealId: string) => Promise<void>;
  voteDeal: (dealId: string, type: "valid" | "expired") => Promise<void>;
  submitDeal: (input: {
    provider: string;
    title: string;
    quota_text: string;
    estimated_value_cny?: number | null;
    is_api?: boolean;
    models_summary?: string;
    requirements: string[];
    cycle: DealCycle;
    claim_url: string;
    description: string;
  }) => Promise<{ ok: boolean; message: string }>;

  resets: ResetMonitor[];
  reportResetStatus: (resetId: string, status: "ok" | "delay") => Promise<void>;

  posts: CommunityPost[];
  likedPostIds: string[];
  toggleLikePost: (postId: string) => void;
  createPost: (input: {
    node: CommunityNode;
    title: string;
    content: string;
    related_news_id?: string | null;
    related_deal_id?: string | null;
  }) => Promise<{ ok: boolean; message: string }>;
  addComment: (postId: string, content: string) => Promise<{ ok: boolean; message: string }>;
  deletePost: (postId: string) => Promise<void>;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

function safeReadLS<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteLS<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota error
  }
}

const BADGE_PALETTE = [
  "bg-zinc-900",
  "bg-teal-700",
  "bg-blue-600",
  "bg-indigo-600",
  "bg-orange-600",
  "bg-emerald-600",
  "bg-rose-600",
  "bg-cyan-600",
];

function normalizeDealRow(row: Record<string, unknown>, idx: number): TokenDeal {
  const provider = String(row.provider || "AI 平台");
  const usd = row.estimated_value_usd != null ? Number(row.estimated_value_usd) : null;
  const cny =
    row.estimated_value_cny != null
      ? Number(row.estimated_value_cny)
      : usd != null
      ? Math.round(usd * 7.2)
      : null;
  const reqs = Array.isArray(row.requirements) ? row.requirements.map(String) : [];
  const isApi =
    typeof row.is_api === "boolean"
      ? row.is_api
      : !reqs.some((r) => r.includes("限产品内使用"));
  const quotaText = String(row.quota_text || "");
  const desc = String(row.description || "");
  return {
    id: String(row.id),
    provider,
    short_name: String(row.short_name || provider.split(" ")[0].slice(0, 8)),
    badge_color: String(row.badge_color || BADGE_PALETTE[idx % BADGE_PALETTE.length]),
    title: String(row.title || ""),
    quota_text: quotaText,
    display_value: String(row.display_value || (cny ? `≈¥${cny}` : "免费额度")),
    estimated_value_cny: cny,
    estimated_value_usd: usd,
    is_api: isApi,
    model_scope: row.model_scope === "all" ? "all" : "partial",
    models_summary: String(row.models_summary || quotaText),
    requirements: reqs,
    cycle: (row.cycle as DealCycle) || "once",
    cta_type: row.cta_type === "use" ? "use" : "claim",
    expires_in_days: row.expires_in_days != null ? Number(row.expires_in_days) : null,
    expire_date_text: row.expire_date_text ? String(row.expire_date_text) : "持续有效",
    claim_url: String(row.claim_url || "#"),
    claim_steps: String(row.claim_steps || desc || "点击右侧「去领」按钮前往官方页面按提示领取。"),
    description: desc,
    valid_votes: Number(row.valid_votes || 0),
    expired_votes: Number(row.expired_votes || 0),
    status: (row.status as TokenDeal["status"]) || "approved",
    verified_at: String(row.verified_at || new Date().toISOString()),
  };
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const mode: "supabase" | "local" = isSupabaseConfigured ? "supabase" : "local";

  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">("light");
  const [user, setUser] = useState<AppUser | null>(null);

  const [news, setNews] = useState<NewsItem[]>(SEED_NEWS);
  const [upvotedNewsIds, setUpvotedNewsIds] = useState<string[]>([]);

  const [deals, setDeals] = useState<TokenDeal[]>(SEED_DEALS);
  const [claimedDealMap, setClaimedDealMap] = useState<Record<string, string>>({});

  const [resets, setResets] = useState<ResetMonitor[]>(SEED_RESETS);

  const [posts, setPosts] = useState<CommunityPost[]>(SEED_POSTS);
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);

  // 初始化主题与本地持久化数据
  useEffect(() => {
    const savedTheme = safeReadLS<"dark" | "light">(LS_KEYS.THEME, "light");
    setTheme(savedTheme);
    document.documentElement.classList.toggle("dark", savedTheme === "dark");

    setClaimedDealMap(safeReadLS<Record<string, string>>(LS_KEYS.CLAIMED_DEALS, {}));
    setLikedPostIds(safeReadLS<string[]>(LS_KEYS.LIKED_POSTS, []));
    setUpvotedNewsIds(safeReadLS<string[]>(LS_KEYS.UPVOTED_NEWS, []));

    if (mode === "local") {
      setUser(safeReadLS<AppUser | null>(LS_KEYS.LOCAL_USER, null));
      setDeals(safeReadLS<TokenDeal[]>(LS_KEYS.LOCAL_DEALS, SEED_DEALS));
      setPosts(safeReadLS<CommunityPost[]>(LS_KEYS.LOCAL_POSTS, SEED_POSTS));
      setResets(safeReadLS<ResetMonitor[]>(LS_KEYS.LOCAL_RESETS, SEED_RESETS));
      setLoading(false);
      return;
    }

    // Supabase 生产云端模式加载
    const sb = getSupabaseClient();
    if (!sb) {
      setLoading(false);
      return;
    }

    let mounted = true;

    async function hydrateFromSupabase() {
      if (!sb) return;
      try {
        const [
          { data: sessionData },
          { data: newsRows },
          { data: dealRows },
          { data: resetRows },
          { data: postRows },
          { data: commentRows },
        ] = await Promise.all([
          sb.auth.getSession(),
          sb
            .from("news_items")
            .select("*")
            .eq("status", "published")
            .order("published_at", { ascending: false })
            .limit(80),
          sb
            .from("token_deals")
            .select("*")
            .in("status", ["approved", "expired"])
            .order("verified_at", { ascending: false }),
          sb.from("reset_monitors").select("*").order("product_name", { ascending: true }),
          sb
            .from("community_posts")
            .select("*")
            .eq("status", "published")
            .order("is_pinned", { ascending: false })
            .order("created_at", { ascending: false })
            .limit(60),
          sb
            .from("community_comments")
            .select("*")
            .eq("status", "published")
            .order("created_at", { ascending: true }),
        ]);

        if (!mounted) return;

        if (newsRows && newsRows.length > 0) setNews(newsRows as NewsItem[]);
        if (dealRows && dealRows.length > 0) {
          setDeals(
            (dealRows as Record<string, unknown>[]).map((r, i) =>
              normalizeDealRow(r, i)
            )
          );
        }
        if (resetRows && resetRows.length > 0) {
          // 保留本地校准后的完整日历结构，避免不完整云端行覆盖
        }
        if (postRows && postRows.length > 0) {
          const commentsByPost = new Map<string, CommunityComment[]>();
          (commentRows || []).forEach((c) => {
            const list = commentsByPost.get(c.post_id) || [];
            list.push(c as CommunityComment);
            commentsByPost.set(c.post_id, list);
          });
          setPosts(
            (postRows as CommunityPost[]).map((p) => ({
              ...p,
              comments: commentsByPost.get(p.id) || [],
            }))
          );
        }

        const authUser = sessionData.session?.user;
        if (authUser) {
          const { data: profile } = await sb
            .from("profiles")
            .select("username, role")
            .eq("id", authUser.id)
            .single();

          if (mounted) {
            setUser({
              id: authUser.id,
              username:
                profile?.username ||
                authUser.user_metadata?.user_name ||
                authUser.email?.split("@")[0] ||
                "AI 极客",
              email: authUser.email,
              role: (profile?.role as "user" | "admin") || "user",
            });
          }

          const { data: claimRows } = await sb
            .from("user_deal_claims")
            .select("deal_id, claimed_at")
            .eq("user_id", authUser.id);
          if (mounted && claimRows) {
            const merged: Record<string, string> = {};
            claimRows.forEach((r) => {
              merged[r.deal_id] = r.claimed_at;
            });
            setClaimedDealMap(merged);
          }
        }
      } catch (err) {
        console.error("Supabase hydrate failed, fallback to seed:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    hydrateFromSupabase();

    const { data: authListener } = sb.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setUser(null);
      } else {
        setUser({
          id: session.user.id,
          username:
            session.user.user_metadata?.user_name ||
            session.user.email?.split("@")[0] ||
            "AI 极客",
          email: session.user.email,
          role: "user",
        });
      }
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [mode]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      safeWriteLS(LS_KEYS.THEME, next);
      return next;
    });
  };

  const loginDemoUser = (username: string) => {
    const clean = username.trim() || "AI 极客";
    const demo: AppUser = {
      id: `local-${Date.now()}`,
      username: clean,
      role: clean === "站长" || clean.toLowerCase() === "admin" ? "admin" : "user",
      isLocalDemo: true,
    };
    setUser(demo);
    safeWriteLS(LS_KEYS.LOCAL_USER, demo);
  };

  const loginWithOAuth = async (provider: "github" | "google") => {
    const sb = getSupabaseClient();
    if (!sb) return;
    await sb.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
  };

  const loginWithEmailOtp = async (email: string) => {
    const sb = getSupabaseClient();
    if (!sb) {
      return { ok: false, message: "当前为本地体验模式，请直接输入昵称登录。" };
    }
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: "登录链接已发送到你的邮箱，请查收。" };
  };

  const logout = async () => {
    if (mode === "supabase") {
      const sb = getSupabaseClient();
      await sb?.auth.signOut();
    }
    setUser(null);
    safeWriteLS(LS_KEYS.LOCAL_USER, null);
  };

  const toggleUpvoteNews = (newsId: string) => {
    const exists = upvotedNewsIds.includes(newsId);
    const nextIds = exists
      ? upvotedNewsIds.filter((id) => id !== newsId)
      : [...upvotedNewsIds, newsId];
    setUpvotedNewsIds(nextIds);
    safeWriteLS(LS_KEYS.UPVOTED_NEWS, nextIds);
    setNews((prev) =>
      prev.map((n) =>
        n.id === newsId ? { ...n, upvotes: Math.max(0, n.upvotes + (exists ? -1 : 1)) } : n
      )
    );
  };

  const toggleClaimDeal = async (dealId: string) => {
    const already = Boolean(claimedDealMap[dealId]);
    const nextMap = { ...claimedDealMap };
    if (already) {
      delete nextMap[dealId];
    } else {
      nextMap[dealId] = new Date().toISOString();
    }
    setClaimedDealMap(nextMap);
    safeWriteLS(LS_KEYS.CLAIMED_DEALS, nextMap);

    if (mode === "supabase" && user && !user.isLocalDemo) {
      const sb = getSupabaseClient();
      if (!sb) return;
      if (already) {
        await sb
          .from("user_deal_claims")
          .delete()
          .eq("user_id", user.id)
          .eq("deal_id", dealId);
      } else {
        await sb
          .from("user_deal_claims")
          .upsert({ user_id: user.id, deal_id: dealId, claimed_at: nextMap[dealId] });
      }
    }
  };

  const voteDeal = async (dealId: string, type: "valid" | "expired") => {
    setDeals((prev) => {
      const next = prev.map((d) =>
        d.id === dealId
          ? {
              ...d,
              valid_votes: type === "valid" ? d.valid_votes + 1 : d.valid_votes,
              expired_votes: type === "expired" ? d.expired_votes + 1 : d.expired_votes,
              verified_at: type === "valid" ? new Date().toISOString() : d.verified_at,
            }
          : d
      );
      if (mode === "local") safeWriteLS(LS_KEYS.LOCAL_DEALS, next);
      return next;
    });
  };

  const submitDeal: AppStoreContextValue["submitDeal"] = async (input) => {
    const cny = input.estimated_value_cny ?? null;
    const newDeal: TokenDeal = {
      id: `deal-${Date.now()}`,
      provider: input.provider.trim(),
      short_name: input.provider.trim().slice(0, 8),
      badge_color: "bg-teal-600",
      title: input.title.trim(),
      quota_text: input.quota_text.trim(),
      display_value: cny ? `≈¥${cny}` : "免费额度",
      estimated_value_cny: cny,
      estimated_value_usd: cny ? Math.round(cny / 7.2) : null,
      is_api: input.is_api ?? true,
      model_scope: "partial",
      models_summary: input.models_summary?.trim() || input.quota_text.trim(),
      requirements: input.requirements,
      cycle: input.cycle,
      cta_type: "claim",
      expires_in_days: null,
      expire_date_text: "社区爆料",
      claim_url: input.claim_url.trim(),
      claim_steps: input.description.trim() || "点击右侧「去领」按钮前往官方页面按提示领取。",
      description: input.description.trim(),
      valid_votes: 1,
      expired_votes: 0,
      status: mode === "local" ? "approved" : "pending",
      verified_at: new Date().toISOString(),
    };

    if (mode === "supabase") {
      const sb = getSupabaseClient();
      if (!sb || !user) return { ok: false, message: "请先登录后再爆料新羊毛。" };
      const { error } = await sb.from("token_deals").insert({
        provider: newDeal.provider,
        title: newDeal.title,
        quota_text: newDeal.quota_text,
        estimated_value_usd: newDeal.estimated_value_usd,
        requirements: newDeal.requirements,
        cycle: newDeal.cycle,
        claim_url: newDeal.claim_url,
        description: newDeal.description,
        status: "pending",
        submitted_by: user.id,
      });
      if (error) return { ok: false, message: error.message };
      return { ok: true, message: "爆料已提交，管理员审核通过后将展示在羊毛列表中！" };
    }

    setDeals((prev) => {
      const next = [newDeal, ...prev];
      safeWriteLS(LS_KEYS.LOCAL_DEALS, next);
      return next;
    });
    return { ok: true, message: "爆料成功！已直接上架到羊毛列表与卡册。" };
  };

  const reportResetStatus = async (resetId: string, status: "ok" | "delay") => {
    setResets((prev) => {
      const next = prev.map((r) =>
        r.id === resetId
          ? {
              ...r,
              confirm_ok_count: status === "ok" ? r.confirm_ok_count + 1 : r.confirm_ok_count,
              confirm_delay_count:
                status === "delay" ? r.confirm_delay_count + 1 : r.confirm_delay_count,
              updated_at: new Date().toISOString(),
            }
          : r
      );
      if (mode === "local") safeWriteLS(LS_KEYS.LOCAL_RESETS, next);
      return next;
    });
  };

  const toggleLikePost = (postId: string) => {
    const exists = likedPostIds.includes(postId);
    const nextIds = exists
      ? likedPostIds.filter((id) => id !== postId)
      : [...likedPostIds, postId];
    setLikedPostIds(nextIds);
    safeWriteLS(LS_KEYS.LIKED_POSTS, nextIds);
    setPosts((prev) => {
      const next = prev.map((p) =>
        p.id === postId
          ? { ...p, likes_count: Math.max(0, p.likes_count + (exists ? -1 : 1)) }
          : p
      );
      if (mode === "local") safeWriteLS(LS_KEYS.LOCAL_POSTS, next);
      return next;
    });
  };

  const createPost: AppStoreContextValue["createPost"] = async (input) => {
    if (!user) return { ok: false, message: "请先在右上角登录后再发帖。" };
    const newPost: CommunityPost = {
      id: `post-${Date.now()}`,
      author_id: user.id,
      author_name: user.username,
      node: input.node,
      title: input.title.trim(),
      content: input.content.trim(),
      related_news_id: input.related_news_id ?? null,
      related_deal_id: input.related_deal_id ?? null,
      likes_count: 1,
      comments_count: 0,
      is_pinned: false,
      created_at: new Date().toISOString(),
      comments: [],
    };

    if (mode === "supabase") {
      const sb = getSupabaseClient();
      if (!sb) return { ok: false, message: "Supabase 未初始化" };
      const { data, error } = await sb
        .from("community_posts")
        .insert({
          author_id: user.id,
          author_name: user.username,
          node: newPost.node,
          title: newPost.title,
          content: newPost.content,
          related_news_id: newPost.related_news_id,
          related_deal_id: newPost.related_deal_id,
        })
        .select()
        .single();
      if (error) return { ok: false, message: error.message };
      setPosts((prev) => [{ ...(data as CommunityPost), comments: [] }, ...prev]);
      return { ok: true, message: "发帖成功！" };
    }

    setPosts((prev) => {
      const next = [newPost, ...prev];
      safeWriteLS(LS_KEYS.LOCAL_POSTS, next);
      return next;
    });
    return { ok: true, message: "发帖成功！" };
  };

  const addComment = async (postId: string, content: string) => {
    if (!user) return { ok: false, message: "请先在右上角登录后再回复。" };
    const clean = content.trim();
    if (!clean) return { ok: false, message: "回复内容不能为空。" };

    const newComment: CommunityComment = {
      id: `c-${Date.now()}`,
      post_id: postId,
      author_id: user.id,
      author_name: user.username,
      content: clean,
      created_at: new Date().toISOString(),
    };

    if (mode === "supabase") {
      const sb = getSupabaseClient();
      if (!sb) return { ok: false, message: "Supabase 未初始化" };
      const { data, error } = await sb
        .from("community_comments")
        .insert({
          post_id: postId,
          author_id: user.id,
          author_name: user.username,
          content: clean,
        })
        .select()
        .single();
      if (error) return { ok: false, message: error.message };
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments_count: p.comments_count + 1,
                comments: [...(p.comments || []), data as CommunityComment],
              }
            : p
        )
      );
      return { ok: true, message: "回复成功！" };
    }

    setPosts((prev) => {
      const next = prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments_count: p.comments_count + 1,
              comments: [...(p.comments || []), newComment],
            }
          : p
      );
      safeWriteLS(LS_KEYS.LOCAL_POSTS, next);
      return next;
    });
    return { ok: true, message: "回复成功！" };
  };

  const deletePost = async (postId: string) => {
    if (mode === "supabase") {
      const sb = getSupabaseClient();
      await sb?.from("community_posts").delete().eq("id", postId);
    }
    setPosts((prev) => {
      const next = prev.filter((p) => p.id !== postId);
      if (mode === "local") safeWriteLS(LS_KEYS.LOCAL_POSTS, next);
      return next;
    });
  };

  return (
    <AppStoreContext.Provider
      value={{
        mode,
        loading,
        theme,
        toggleTheme,
        user,
        loginDemoUser,
        loginWithOAuth,
        loginWithEmailOtp,
        logout,
        news,
        upvotedNewsIds,
        toggleUpvoteNews,
        deals,
        claimedDealMap,
        toggleClaimDeal,
        voteDeal,
        submitDeal,
        resets,
        reportResetStatus,
        posts,
        likedPostIds,
        toggleLikePost,
        createPost,
        addComment,
        deletePost,
      }}
    >
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error("useAppStore must be used inside AppStoreProvider");
  return ctx;
}
