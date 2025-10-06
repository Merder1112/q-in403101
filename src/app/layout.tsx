import type { Metadata } from "next";
import type { ReactNode } from "react";

import Header from "@/components/Header";
import { getCurrentUser } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "IN403 Community",
  description: "พื้นที่รวมเพื่อน IN403 สำหรับพูดคุยและอัปเดตข่าวสาร",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();

  return (
    <html lang="th">
      <body className="app-body">
        <div className="app-bg">
          <div className="app-blob app-blob-one" />
          <div className="app-blob app-blob-two" />
        </div>
        <Header user={user} />
        <main className="container main-content">{children}</main>
      </body>
    </html>
  );
}
