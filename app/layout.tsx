import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Music Curator",
  description: "Music Curator App",
};

type ThemeMode = "light" | "dark";

const THEME_COOKIE_KEY = "music-curator-theme";

function resolveThemeFromCookie(themeCookie: string | undefined): ThemeMode {
  return themeCookie === "light" ? "light" : "dark";
}
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const cookieStore = await cookies();
  const theme = resolveThemeFromCookie(
    cookieStore.get(THEME_COOKIE_KEY)?.value,
  );

  return (
    <html
      lang="en"
      data-theme={theme}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
