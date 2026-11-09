import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'TVCI DocMaster — Hệ thống Soạn thảo & Chuẩn hóa Thể thức Văn bản NĐ 30',
  description:
    'Hệ thống soạn thảo, kiểm tra thể thức Nghị định 30/2020/NĐ-CP, biểu mẫu hành chính và AI trợ lý văn phòng TVCI.',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className={inter.variable}>
      <body className="min-h-screen w-full flex flex-col antialiased">
        {children}
      </body>
    </html>
  );
}
