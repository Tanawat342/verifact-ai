import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VeriFact AI — ตรวจสอบข่าวปลอมด้วย AI",
  description: "เว็บแอปตรวจสอบความน่าเชื่อถือของข่าวและข้อความ ด้วยเทคโนโลยี AI วิเคราะห์จากแหล่งข้อมูลที่เชื่อถือได้ พร้อมอธิบายเหตุผลประกอบ",
  keywords: ["fact check", "ข่าวปลอม", "ตรวจสอบข่าว", "AI", "fake news"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body>
        {children}
      </body>
    </html>
  );
}
