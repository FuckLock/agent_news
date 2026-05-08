import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Global Alpha Radar",
  description: "个人全球信息差学习与投资假设工作台",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
