import React from "react";

export function BrandLogo() {
  return (
    <span className="inline-flex items-baseline gap-1 select-none">
      <svg
        viewBox="0 0 14 12"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="w-[26px] h-[22px] relative top-[3px] shrink-0"
      >
        {/* 头顶“砰！”炸开的橙金小火花 */}
        <rect x="2" y="0" width="1" height="1" fill="#FFC247" />
        <rect x="6" y="0" width="2" height="1" fill="#FFC247" />
        <rect x="11" y="0" width="1" height="1" fill="#FFC247" />
        <rect x="5" y="1" width="1" height="1" fill="#FF7A2F" />
        <rect x="6" y="1" width="2" height="1" fill="#FFC247" />
        <rect x="8" y="1" width="1" height="1" fill="#FF7A2F" />

        {/* 顶部炭黑像素轮廓 */}
        <rect x="4" y="2" width="2" height="1" className="fill-zinc-900 dark:fill-zinc-100" />
        <rect x="6" y="2" width="2" height="1" fill="#FF7A2F" />
        <rect x="8" y="2" width="2" height="1" className="fill-zinc-900 dark:fill-zinc-100" />

        {/* 圆润纯白小团子 */}
        <rect x="2" y="3" width="2" height="1" className="fill-zinc-900 dark:fill-zinc-100" />
        <rect x="4" y="3" width="6" height="1" fill="#FFFFFF" />
        <rect x="10" y="3" width="2" height="1" className="fill-zinc-900 dark:fill-zinc-100" />

        <rect x="1" y="4" width="1" height="5" className="fill-zinc-900 dark:fill-zinc-100" />
        <rect x="2" y="4" width="10" height="5" fill="#FFFFFF" />
        <rect x="12" y="4" width="1" height="5" className="fill-zinc-900 dark:fill-zinc-100" />

        {/* 豆豆眼 */}
        <rect x="4" y="6" width="1" height="2" fill="#18181B" />
        <rect x="9" y="6" width="1" height="2" fill="#18181B" />

        {/* 桃粉腮红 + 微笑小嘴 */}
        <rect x="3" y="8" width="1" height="1" fill="#FF7A93" />
        <rect x="6" y="8" width="2" height="1" fill="#18181B" />
        <rect x="10" y="8" width="1" height="1" fill="#FF7A93" />

        {/* 下颌 + 薄荷青微影 */}
        <rect x="2" y="9" width="1" height="1" className="fill-zinc-900 dark:fill-zinc-100" />
        <rect x="3" y="9" width="8" height="1" fill="#FFFFFF" />
        <rect x="11" y="9" width="1" height="1" className="fill-zinc-900 dark:fill-zinc-100" />

        <rect x="3" y="10" width="1" height="1" className="fill-zinc-900 dark:fill-zinc-100" />
        <rect x="4" y="10" width="6" height="1" fill="#CCFBF1" />
        <rect x="10" y="10" width="1" height="1" className="fill-zinc-900 dark:fill-zinc-100" />

        {/* 底部闭合描边 */}
        <rect x="4" y="11" width="6" height="1" className="fill-zinc-900 dark:fill-zinc-100" />
      </svg>
      <span className="text-[20px] font-black tracking-tight leading-none text-[var(--text-primary)]">
        砰砰
      </span>
      <span className="text-[20px] font-black tracking-tight leading-none text-[var(--text-primary)] underline decoration-2 underline-offset-4 decoration-teal-600 dark:decoration-teal-400">
        AI
      </span>
    </span>
  );
}
