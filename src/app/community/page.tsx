"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Heart,
  MessageSquare,
  Pin,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { formatRelativeTime, NODE_META } from "@/lib/format";
import type { CommunityNode } from "@/lib/types";

function CommunityContent() {
  const searchParams = useSearchParams();
  const {
    user,
    posts,
    likedPostIds,
    toggleLikePost,
    createPost,
    addComment,
    deletePost,
  } = useAppStore();

  const [activeNode, setActiveNode] = useState<"all" | CommunityNode>("all");
  const [selectedPostId, setSelectedPostId] = useState<string | null>(
    posts[0]?.id ?? null
  );
  const [commentText, setCommentText] = useState("");
  const [newPostOpen, setNewPostOpen] = useState(false);

  // 发帖表单
  const [postNode, setPostNode] = useState<CommunityNode>("deals");
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [relatedNewsId, setRelatedNewsId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [handledDiscussId, setHandledDiscussId] = useState<string | null>(null);

  // 响应从首页资讯点击「讨论」带过来的参数
  useEffect(() => {
    const discussId = searchParams.get("discuss");
    const discussTitle = searchParams.get("title") || "";
    const discussUrl = searchParams.get("url") || "";
    if (!discussId || discussId === handledDiscussId) return;

    setHandledDiscussId(discussId);
    const existing = posts.find((p) => p.related_news_id === discussId);
    if (existing) {
      setActiveNode("all");
      setSelectedPostId(existing.id);
      setFeedback(`已定位到《${discussTitle.slice(0, 24)}》的关联讨论帖`);
      setTimeout(() => setFeedback(""), 4000);
      return;
    }

    // 预填发起资讯讨论表单
    setPostNode("tools");
    setPostTitle(`[资讯讨论] ${discussTitle}`);
    setPostContent(
      discussUrl ? `原文链接：${discussUrl}\n\n我的看法：` : "我的看法："
    );
    setRelatedNewsId(discussId);

    if (user) {
      setNewPostOpen(true);
    } else {
      setFeedback(
        `已准备好针对「${discussTitle.slice(
          0,
          20
        )}...」的讨论草稿，请先点击右上角「登录」，再点「发布新主题」一键发出！`
      );
    }
  }, [searchParams, posts, user, handledDiscussId]);

  const filteredPosts = useMemo(() => {
    return posts.filter((p) =>
      activeNode === "all" ? true : p.node === activeNode
    );
  }, [posts, activeNode]);

  const selectedPost = useMemo(() => {
    return (
      filteredPosts.find((p) => p.id === selectedPostId) ??
      filteredPosts[0] ??
      null
    );
  }, [filteredPosts, selectedPostId]);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(""), 3500);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) return;
    const res = await createPost({
      node: postNode,
      title: postTitle,
      content: postContent,
      related_news_id: relatedNewsId,
    });
    showFeedback(res.message);
    if (res.ok) {
      setNewPostOpen(false);
      setPostTitle("");
      setPostContent("");
      setRelatedNewsId(null);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPost || !commentText.trim()) return;
    const res = await addComment(selectedPost.id, commentText);
    showFeedback(res.message);
    if (res.ok) setCommentText("");
  };

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div className="rounded-[24px] bg-[var(--bg-card)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-teal-700 dark:text-teal-400" />
            砰砰AI 交流社区
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            交流免费 Token 羊毛实测、模型重置与限额避坑、AI 资讯与工作流实战。
          </p>
        </div>
        <button
          onClick={() => {
            if (!user) {
              showFeedback("请先点击右上角「登录」后再发帖。");
              return;
            }
            setNewPostOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-sm font-semibold transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          发布新主题
        </button>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-[#FFF4D6] dark:bg-amber-500/15 px-4 py-3 text-sm text-amber-900 dark:text-amber-300 font-medium">
          {feedback}
        </div>
      )}

      {/* 节点胶囊切换 */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveNode("all")}
          className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
            activeNode === "all"
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-semibold"
              : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          }`}
        >
          全部主题 ({posts.length})
        </button>
        {(Object.keys(NODE_META) as CommunityNode[]).map((nodeKey) => (
          <button
            key={nodeKey}
            onClick={() => setActiveNode(nodeKey)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
              activeNode === nodeKey
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-semibold"
                : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            {NODE_META[nodeKey].label}
          </button>
        ))}
      </div>

      {/* 左右分栏：主题列表 + 帖子详情与评论 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 左侧列表 */}
        <div className="lg:col-span-5 space-y-2.5">
          {filteredPosts.length === 0 ? (
            <div className="rounded-[22px] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--text-muted)]">
              该板块还没有主题，来发第一条吧！
            </div>
          ) : (
            filteredPosts.map((post) => {
              const meta = NODE_META[post.node];
              const isSelected = selectedPost?.id === post.id;
              return (
                <button
                  key={post.id}
                  onClick={() => setSelectedPostId(post.id)}
                  className={`w-full text-left rounded-[20px] p-4 transition-all cursor-pointer ${
                    isSelected
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-sm"
                      : "bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        isSelected
                          ? "bg-white/15 text-white dark:bg-black/10 dark:text-zinc-900"
                          : `border ${meta.colorClass}`
                      }`}
                    >
                      {meta.label}
                    </span>
                    {post.is_pinned && (
                      <span
                        className={`inline-flex items-center gap-0.5 text-[10px] font-semibold ${
                          isSelected ? "text-[#FFC247]" : "text-amber-600"
                        }`}
                      >
                        <Pin className="w-3 h-3" /> 置顶
                      </span>
                    )}
                    <span
                      className={`text-[11px] ml-auto ${
                        isSelected
                          ? "text-white/60 dark:text-zinc-600"
                          : "text-[var(--text-muted)]"
                      }`}
                    >
                      {formatRelativeTime(post.created_at)}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold leading-snug line-clamp-2">
                    {post.title}
                  </h3>
                  <div
                    className={`mt-2.5 flex items-center justify-between text-[11px] ${
                      isSelected
                        ? "text-white/70 dark:text-zinc-600"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    <span>@{post.author_name}</span>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3 h-3" /> {post.likes_count}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" />{" "}
                        {post.comments_count}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* 右侧详情与评论 */}
        <div className="lg:col-span-7">
          {selectedPost ? (
            <div className="rounded-[24px] bg-[var(--bg-card)] p-6 space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        NODE_META[selectedPost.node].colorClass
                      }`}
                    >
                      {NODE_META[selectedPost.node].label}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      @{selectedPost.author_name} ·{" "}
                      {formatRelativeTime(selectedPost.created_at)}
                    </span>
                  </div>
                  {(user?.role === "admin" ||
                    (user && user.id === selectedPost.author_id)) && (
                    <button
                      onClick={() => deletePost(selectedPost.id)}
                      title="删除帖子"
                      className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-black leading-snug">
                  {selectedPost.title}
                </h2>
                <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
                  {selectedPost.content}
                </p>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    onClick={() => toggleLikePost(selectedPost.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      likedPostIds.includes(selectedPost.id)
                        ? "bg-rose-500 text-white"
                        : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-rose-500"
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" />
                    赞同 {selectedPost.likes_count}
                  </button>
                </div>
              </div>

              {/* 评论列表 */}
              <div className="pt-4 border-t border-[var(--border-color)] space-y-3">
                <h3 className="text-xs font-semibold text-[var(--text-muted)]">
                  全部回复 ({selectedPost.comments?.length || 0})
                </h3>

                {(selectedPost.comments || []).length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-3">
                    暂无回复，快来抢沙发分享你的看法。
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {(selectedPost.comments || []).map((c, idx) => (
                      <div
                        key={c.id}
                        className="rounded-2xl bg-[var(--bg-surface)] p-4 text-sm"
                      >
                        <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-1">
                          <span className="font-bold text-[var(--text-primary)]">
                            @{c.author_name}
                          </span>
                          <span>
                            #{idx + 1} · {formatRelativeTime(c.created_at)}
                          </span>
                        </div>
                        <p className="text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
                          {c.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* 回复框 */}
                <form onSubmit={handleAddComment} className="pt-2 flex gap-2">
                  <input
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder={
                      user
                        ? `以 @${user.username} 的身份发表回复...`
                        : "请先点击右上角「登录」后参与讨论"
                    }
                    className="flex-1 px-4 py-2.5 rounded-full bg-[var(--bg-surface)] text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/15"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 text-white text-sm font-semibold cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    回复
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="rounded-[24px] bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
              选择左侧任意主题查看详情与回复
            </div>
          )}
        </div>
      </div>

      {/* 发帖弹窗 */}
      {newPostOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-[24px] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">
                {relatedNewsId ? "发起资讯讨论" : "发布新主题"}
              </h2>
              <button
                onClick={() => setNewPostOpen(false)}
                className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-card)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-3.5">
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  选择节点
                </label>
                <select
                  value={postNode}
                  onChange={(e) => setPostNode(e.target.value as CommunityNode)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[var(--bg-card)] text-sm focus:outline-none"
                >
                  {(Object.keys(NODE_META) as CommunityNode[]).map((k) => (
                    <option key={k} value={k}>
                      {NODE_META[k].label} — {NODE_META[k].desc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  标题 *
                </label>
                <input
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="清晰概括你要分享的羊毛、问题或讨论"
                  className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-card)] text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  正文 *
                </label>
                <textarea
                  required
                  rows={5}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder="写下你的实测体验、操作步骤或问题详情..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-card)] text-sm focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 text-white font-semibold text-sm cursor-pointer"
              >
                立即发布
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CommunityPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[24px] bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
          正在加载砰砰AI社区...
        </div>
      }
    >
      <CommunityContent />
    </Suspense>
  );
}
