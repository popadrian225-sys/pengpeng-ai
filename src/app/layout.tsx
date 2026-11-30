import type { Metadata } from "next";
import "./globals.css";
import { AppStoreProvider } from "@/lib/store";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "砰砰AI | 实时 AI 资讯 · Token 羊毛 · 模型重置监控 · 交流社区",
  description:
    "砰砰AI：面向 AI 开发者与重度用户的实时资讯聚合、免费 Token 羊毛卡册、主流模型额度重置监控与极简交流社区。",
  icons: {
    icon: "/logo.svg",
    apple: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col antialiased">
        <AppStoreProvider>
          <Navbar />
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6">
            {children}
          </main>
          <footer className="border-t border-[var(--border-color)] py-6 text-center text-xs text-[var(--text-muted)]">
            <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
              <span>砰砰AI · 零成本轻量 AI 资讯与羊毛社区</span>
              <span>数据来源均为官方公开页面及社区众包核验，点击原文可核查一手出处</span>
            </div>
          </footer>
        </AppStoreProvider>
      </body>
    </html>
  );
}
