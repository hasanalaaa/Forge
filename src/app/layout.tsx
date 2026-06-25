import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Forge — LLM Evaluation & Prompt Engineering",
    template: "%s | Forge",
  },
  description:
    "Self-hostable LLM evaluation and prompt engineering platform. Write, test, and optimize prompts across multiple AI models.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  openGraph: {
    title: "Forge — LLM Evaluation & Prompt Engineering",
    description:
      "Self-hostable LLM evaluation and prompt engineering platform.",
    type: "website",
    siteName: "Forge",
  },
  twitter: {
    card: "summary_large_image",
    title: "Forge — LLM Evaluation & Prompt Engineering",
  },
  robots: {
    index: true,
    follow: true,
  },
};

/**
 * Blocking theme script to prevent FOUC.
 * Reads localStorage and sets data-theme on <html> before React hydrates.
 */
const themeScript = `
(function() {
  try {
    var theme = localStorage.getItem('forge-theme') || 'dark';
    if (theme === 'system') {
      theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', theme);
  } catch(e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh bg-bg-base text-text-primary font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

