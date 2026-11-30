"use client";

import React, { useMemo, useState } from "react";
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

export default function CommunityPage() {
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
  const [feedback, setFeedback] = useState("");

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
    setTimeout(() => setFeedback(""), 3200);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) return;
    const res = await createPost({
      node: postNode,
      title: postTitle,
      content: postContent,
    });
    showFeedback(res.message);
    if (res.ok) {
      setNewPostOpen(false);
      setPostTitle("");
      setPostContent("");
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
    <div className="space-y-5">
      {/* 头部 */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-gradient-to-r from-teal-50/90 via-[var(--bg-card)] to-sky-50/70 dark:from-teal-500/10 dark:via-[var(--bg-card)] dark:to-sky-500/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-teal-600 dark:text-teal-400" />
            砰砰AI 交流社区
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            交流免费 Token 羊毛实测、模型重置与限额避坑、AI 工具工作流。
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
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          发布新主题
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2.5 text-sm text-indigo-300">
          {feedback}
        </div>
      )}

      {/* 节点切换 */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveNode("all")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
            activeNode === "all"
              ? "bg-indigo-600 text-white"
              : "bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)]"
          }`}
        >
          全部主题 ({posts.length})
        </button>
        {(Object.keys(NODE_META) as CommunityNode[]).map((nodeKey) => (
          <button
            key={nodeKey}
            onClick={() => setActiveNode(nodeKey)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              activeNode === nodeKey
                ? "bg-indigo-600 text-white"
                : "bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)]"
            }`}
          >
            {NODE_META[nodeKey].label}
          </button>
        ))}
      </div>

      {/* 左右分栏：主题列表 + 帖子详情与评论 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 左侧列表 */}
        <div className="lg:col-span-5 space-y-2.5">
          {filteredPosts.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--text-muted)]">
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
                  className={`w-full text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                    isSelected
                      ? "border-indigo-500 bg-indigo-500/5"
                      : "border-[var(--border-color)] bg-[var(--bg-card)] hover:border-indigo-500/40"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${meta.colorClass}`}
                    >
                      {meta.label}
                    </span>
                    {post.is_pinned && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-400 font-medium">
                        <Pin className="w-3 h-3" /> 置顶
                      </span>
                    )}
                    <span className="text-[11px] text-[var(--text-muted)] ml-auto">
                      {formatRelativeTime(post.created_at)}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold leading-snug line-clamp-2">
                    {post.title}
                  </h3>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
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
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 sm:p-6 space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-medium border ${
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
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-bold leading-snug">
                  {selectedPost.title}
                </h2>
                <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
                  {selectedPost.content}
                </p>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    onClick={() => toggleLikePost(selectedPost.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      likedPostIds.includes(selectedPost.id)
                        ? "bg-rose-500/15 text-rose-400 border-rose-500/40"
                        : "border-[var(--border-color)] text-[var(--text-secondary)] hover:text-rose-400"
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
                        className="rounded-xl bg-[var(--bg-subtle)]/60 p-3.5 text-sm"
                      >
                        <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-1">
                          <span className="font-semibold text-[var(--text-primary)]">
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
                    className="flex-1 px-3.5 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    回复
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-muted)]">
              选择左侧任意主题查看详情与回复
            </div>
          )}
        </div>
      </div>

      {/* 发帖弹窗 */}
      {newPostOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">发布新主题</h2>
              <button
                onClick={() => setNewPostOpen(false)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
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
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm"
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
                  className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm"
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
                  className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-page)] text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm cursor-pointer"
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
