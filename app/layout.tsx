import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '薛凤翔｜AI 产品经理作品集',
  description: 'Agent 产品、AI 评测、模型路由与复杂知识工作流作品集。',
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
