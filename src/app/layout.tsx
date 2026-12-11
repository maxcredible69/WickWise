import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../styles/tokens.css";
import "../../design-system/components/bundle.css";
import "../styles/app.css";
import "../styles/ui.css";
import { StoreProvider } from "@/lib/store";
import { themeScript } from "@/components/ThemeToggle";

export const metadata: Metadata = {
  title: { default: "Wickwise", template: "%s · Wickwise" },
  description: "Upload a chart. Get a verdict and levels.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
