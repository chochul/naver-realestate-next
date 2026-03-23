import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '네이버 부동산 검색',
  description: '서울 아파트 실시간 매물 검색',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
