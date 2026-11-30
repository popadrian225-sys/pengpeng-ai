"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import type { NewsItem } from "@/lib/types";

interface DailyDigestModalProps {
  open: boolean;
  onClose: () => void;
  news: NewsItem[];
  totalDealCny: number;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let line = "";
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
      if (lines.length === maxLines) break;
    } else {
      line = test;
    }
  }
  if (lines.length < maxLines && line) {
    lines.push(line);
  } else if (lines.length === maxLines && chars.length > lines.join("").length) {
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + "…";
  }
  return lines;
}

function drawPixelMascot(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  unit: number
) {
  const rects: Array<[number, number, number, number, string]> = [
    [2, 0, 1, 1, "#FFC247"],
    [6, 0, 2, 1, "#FFC247"],
    [11, 0, 1, 1, "#FFC247"],
    [5, 1, 1, 1, "#FF7A2F"],
    [6, 1, 2, 1, "#FFC247"],
    [8, 1, 1, 1, "#FF7A2F"],
    [4, 2, 2, 1, "#18181B"],
    [6, 2, 2, 1, "#FF7A2F"],
    [8, 2, 2, 1, "#18181B"],
    [2, 3, 2, 1, "#18181B"],
    [4, 3, 6, 1, "#FFFFFF"],
    [10, 3, 2, 1, "#18181B"],
    [1, 4, 1, 5, "#18181B"],
    [2, 4, 10, 5, "#FFFFFF"],
    [12, 4, 1, 5, "#18181B"],
    [4, 6, 1, 2, "#18181B"],
    [9, 6, 1, 2, "#18181B"],
    [3, 8, 1, 1, "#FF7A93"],
    [6, 8, 2, 1, "#18181B"],
    [10, 8, 1, 1, "#FF7A93"],
    [2, 9, 1, 1, "#18181B"],
    [3, 9, 8, 1, "#FFFFFF"],
    [11, 9, 1, 1, "#18181B"],
    [3, 10, 1, 1, "#18181B"],
    [4, 10, 6, 1, "#CCFBF1"],
    [10, 10, 1, 1, "#18181B"],
    [4, 11, 6, 1, "#18181B"],
  ];
  for (const [x, y, w, h, fill] of rects) {
    ctx.fillStyle = fill;
    ctx.fillRect(ox + x * unit, oy + y * unit, w * unit, h * unit);
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function DailyDigestModal({
  open,
  onClose,
  news,
  totalDealCny,
}: DailyDigestModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imgDataUrl, setImgDataUrl] = useState<string>("");

  const topItems = news.slice(0, 5);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const W = 750;
    const H = 1120;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1. 纯净高亮白背景
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);

    // 2. 顶部暖灰大圆角 Header 卡
    drawRoundedRect(ctx, 36, 36, W - 72, 168, 28);
    ctx.fillStyle = "#F5F5F3";
    ctx.fill();

    // 绘制微像素「砰砰AI」吉祥物
    drawPixelMascot(ctx, 68, 68, 3.5);

    ctx.fillStyle = "#18181B";
    ctx.font = "900 34px -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText("砰砰AI", 130, 102);

    // 深青绿下划线点缀
    ctx.fillStyle = "#0F766E";
    ctx.fillRect(204, 110, 36, 4);

    // 日期胶囊
    const todayText = new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
    }).format(new Date());

    drawRoundedRect(ctx, W - 260, 72, 192, 36, 18);
    ctx.fillStyle = "#18181B";
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 16px -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif";
    ctx.fillText(todayText, W - 240, 96);

    // 副标题
    ctx.fillStyle = "#52525B";
    ctx.font = "500 20px -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText("今日 AI 精选早报 · 实时资讯 / Token 羊毛 / 模型重置", 68, 166);

    // 3. Top 5 资讯卡片区
    let y = 228;
    topItems.forEach((item, idx) => {
      const cardH = 142;
      drawRoundedRect(ctx, 36, y, W - 72, cardH, 22);
      ctx.fillStyle = "#F5F5F3";
      ctx.fill();

      // 序号胶囊
      drawRoundedRect(ctx, 56, y + 20, 34, 24, 12);
      ctx.fillStyle = idx === 0 ? "#FFC247" : "#18181B";
      ctx.fill();
      ctx.fillStyle = idx === 0 ? "#18181B" : "#FFFFFF";
      ctx.font = "800 14px -apple-system, sans-serif";
      ctx.fillText(`0${idx + 1}`, 64, y + 37);

      // 信源名
      ctx.fillStyle = "#71717A";
      ctx.font = "600 15px -apple-system, 'PingFang SC', sans-serif";
      ctx.fillText(item.source_name, 102, y + 37);

      // 标题（最多 2 行）
      ctx.fillStyle = "#18181B";
      ctx.font = "700 21px -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif";
      const titleLines = wrapText(ctx, item.title_zh || item.title, W - 120, 2);
      titleLines.forEach((line, li) => {
        ctx.fillText(line, 56, y + 72 + li * 28);
      });

      // 一句话摘要（单行）
      if (item.summary_zh) {
        ctx.fillStyle = "#52525B";
        ctx.font = "400 15px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
        const sumLines = wrapText(ctx, item.summary_zh, W - 120, 1);
        ctx.fillText(sumLines[0] || "", 56, y + 124);
      }

      y += cardH + 14;
    });

    // 4. 底部引流黑卡
    const footerY = H - 102;
    drawRoundedRect(ctx, 36, footerY, W - 72, 68, 22);
    ctx.fillStyle = "#18181B";
    ctx.fill();

    ctx.fillStyle = "#FFC247";
    ctx.font = "700 18px -apple-system, 'PingFang SC', sans-serif";
    ctx.fillText(`今日还可白嫖 ¥${totalDealCny}+ 免费 Token 羊毛`, 60, footerY + 30);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "500 14px -apple-system, sans-serif";
    const siteHost =
      typeof window !== "undefined"
        ? window.location.host
        : "pengpeng-ai-o5kn.vercel.app";
    ctx.fillText(`访问 ${siteHost} 查看原文、领羊毛与模型重置日历`, 60, footerY + 54);

    setImgDataUrl(canvas.toDataURL("image/png"));
  }, [open, news, totalDealCny, topItems]);

  if (!open) return null;

  const handleDownload = () => {
    if (!imgDataUrl) return;
    const a = document.createElement("a");
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = imgDataUrl;
    a.download = `砰砰AI今日早报-${dateTag}.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[24px] bg-[var(--bg-surface)] p-5 shadow-2xl max-h-[92vh] flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-base">
            <Share2 className="w-4 h-4 text-teal-600" />
            砰砰AI · 今日早报分享图
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-card)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <canvas ref={canvasRef} className="hidden" />

        <div className="overflow-y-auto rounded-2xl bg-[var(--bg-card)] p-2 flex justify-center">
          {imgDataUrl ? (
            <img
              src={imgDataUrl}
              alt="砰砰AI今日早报"
              className="w-full h-auto rounded-xl shadow-sm"
            />
          ) : (
            <div className="py-20 text-xs text-[var(--text-muted)]">
              正在生成高清早报海报...
            </div>
          )}
        </div>

        <button
          onClick={handleDownload}
          className="w-full py-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          保存高清 PNG 早报图
        </button>
      </div>
    </div>
  );
}
