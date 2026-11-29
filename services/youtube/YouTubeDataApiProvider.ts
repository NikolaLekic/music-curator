import { getYouTubeConfig } from "@/config/youtube";
import type { YouTubeSearchRequest, YouTubeVideoCandidate } from "@/types";

import type { YouTubeProvider } from "./YouTubeProvider";

const YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";
const DEFAULT_MAX_RESULTS = 5;
const MAX_ALLOWED_RESULTS = 10;

interface YouTubeSearchApiResponse {
  items?: Array<{
    id?: { videoId?: string };
    snippet?: {
      title?: string;
      channelTitle?: string;
      thumbnails?: {
        high?: { url?: string };
        medium?: { url?: string };
        default?: { url?: string };
      };
    };
  }>;
}

function clampMaxResults(value: number | undefined): number {
  const result = value ?? DEFAULT_MAX_RESULTS;
  return Math.max(1, Math.min(MAX_ALLOWED_RESULTS, result));
}

function mapYouTubeApiError(status: number, body: string): Error {
  if (status === 403 && body.toLowerCase().includes("quota")) {
    return new Error("YouTube quota exceeded. Please try again later.");
  }

  if (status === 401 || status === 403) {
    return new Error("YouTube authentication failed. Check server configuration.");
  }

  if (status === 429) {
    return new Error("YouTube rate limit reached. Please try again later.");
  }

  return new Error("YouTube search request failed.");
}

export class YouTubeDataApiProvider implements YouTubeProvider {
  async searchVideos(
    request: YouTubeSearchRequest,
  ): Promise<YouTubeVideoCandidate[]> {
    const { apiKey } = getYouTubeConfig();
    const query = `${request.artist} ${request.title}`.trim();

    const params = new URLSearchParams({
      key: apiKey,
      part: "snippet",
      type: "video",
      q: query,
      maxResults: String(clampMaxResults(request.maxResults)),
    });

    const response = await fetch(`${YOUTUBE_SEARCH_URL}?${params.toString()}`, {
      method: "GET",
    });

    const bodyText = await response.text();
    if (!response.ok) {
      throw mapYouTubeApiError(response.status, bodyText);
    }

    let payload: YouTubeSearchApiResponse;
    try {
      payload = JSON.parse(bodyText) as YouTubeSearchApiResponse;
    } catch {
      throw new Error("Invalid response from YouTube API.");
    }
    const items = payload.items ?? [];

    return items
      .map<YouTubeVideoCandidate | undefined>((item) => {
        const videoId = item.id?.videoId?.trim();
        const title = item.snippet?.title?.trim();
        const channelTitle = item.snippet?.channelTitle?.trim();
        const thumbnailUrl =
          item.snippet?.thumbnails?.high?.url?.trim() ||
          item.snippet?.thumbnails?.medium?.url?.trim() ||
          item.snippet?.thumbnails?.default?.url?.trim();

        if (!videoId || !title || !channelTitle) {
          return undefined;
        }

        return {
          videoId,
          title,
          channelTitle,
          ...(thumbnailUrl ? { thumbnailUrl } : {}),
        } satisfies YouTubeVideoCandidate;
      })
      .filter(
        (candidate): candidate is YouTubeVideoCandidate =>
          candidate !== undefined,
      );
  }
}
