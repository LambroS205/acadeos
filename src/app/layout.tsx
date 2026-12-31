import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AcadeOS — Hệ sinh thái thông tin quản trị đại học số hợp nhất",
  description:
    "Nền tảng Multi-Tenant quản trị hành chính một cửa, học vụ, biểu đồ năng lực số và kết nối nghề nghiệp.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
