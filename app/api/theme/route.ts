import { cookies } from "next/headers";
import { NextResponse } from "next/server";

type ThemeMode = "light" | "dark";

const THEME_COOKIE_KEY = "music-curator-theme";

function isThemeMode(value: unknown): value is ThemeMode {
  return value === "light" || value === "dark";
}

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const theme = (payload as { theme?: unknown })?.theme;
  if (!isThemeMode(theme)) {
    return NextResponse.json(
      { success: false, error: "Theme must be 'light' or 'dark'." },
      { status: 400 },
    );
  }

  const cookieStore = await cookies();
  cookieStore.set(THEME_COOKIE_KEY, theme, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return NextResponse.json({ success: true });
}
