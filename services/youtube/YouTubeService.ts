import type {
  YouTubeSearchRequest,
  YouTubeTrackResolution,
  YouTubeVideoCandidate,
} from "@/types";

import { getYouTubeConfig } from "@/config/youtube";
import { YouTubeDataApiProvider } from "./YouTubeDataApiProvider";
import { selectBestVideoCandidate } from "./matchVideoCandidate";
import type { YouTubeProvider } from "./YouTubeProvider";

let providerInstance: YouTubeProvider | undefined;

function getYouTubeProvider(): YouTubeProvider {
  if (providerInstance) {
    return providerInstance;
  }

  providerInstance = new YouTubeDataApiProvider();
  return providerInstance;
}

export class YouTubeService {
  private readonly searchCache = new Map<string, YouTubeVideoCandidate[]>();

  private readonly maxTrackSearchesPerPlaylist: number;

  private searchesPerformed = 0;

  private quotaOrRateLimited = false;

  constructor(private readonly provider: YouTubeProvider = getYouTubeProvider()) {
    this.maxTrackSearchesPerPlaylist =
      getYouTubeConfig().maxTrackSearchesPerPlaylist;
  }

  async searchTrack(
    request: YouTubeSearchRequest,
  ): Promise<YouTubeVideoCandidate[]> {
    const cacheKey = this.buildCacheKey(request);
    const cached = this.searchCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    if (this.quotaOrRateLimited) {
      throw new Error("YOUTUBE_QUOTA_OR_RATE_LIMITED");
    }

    if (this.searchesPerformed >= this.maxTrackSearchesPerPlaylist) {
      throw new Error("YOUTUBE_SEARCH_CAP_REACHED");
    }

    this.searchesPerformed += 1;

    try {
      const candidates = await this.provider.searchVideos(request);
      this.searchCache.set(cacheKey, candidates);
      return candidates;
    } catch (error) {
      if (this.isQuotaOrRateLimitError(error)) {
        this.quotaOrRateLimited = true;
      }
      throw error;
    }
  }

  selectBestCandidate(
    candidates: YouTubeVideoCandidate[],
    request: Pick<YouTubeSearchRequest, "artist" | "title">,
  ): YouTubeVideoCandidate | undefined {
    return selectBestVideoCandidate(candidates, request.artist, request.title);
  }

  async resolveTrack(
    request: YouTubeSearchRequest,
  ): Promise<YouTubeTrackResolution> {
    const fallbackSearchUrl = this.buildFallbackSearchUrl(request);
    let candidates: YouTubeVideoCandidate[];

    try {
      candidates = await this.searchTrack(request);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "YOUTUBE_SEARCH_CAP_REACHED"
      ) {
        return {
          resolutionStatus: "unresolved",
          resolutionReason: "search_cap_reached",
          message: "Track search cap reached for this playlist.",
          fallbackSearchUrl,
        };
      }

      if (
        error instanceof Error &&
        error.message === "YOUTUBE_QUOTA_OR_RATE_LIMITED"
      ) {
        return {
          resolutionStatus: "unresolved",
          resolutionReason: "quota_limited",
          message: "YouTube quota is currently limited. Try again later.",
          fallbackSearchUrl,
        };
      }

      const errorMessage =
        error instanceof Error
          ? error.message
          : "YouTube search failed for this track.";

      if (errorMessage.toLowerCase().includes("rate limit")) {
        return {
          resolutionStatus: "unresolved",
          resolutionReason: "rate_limited",
          message: errorMessage,
          fallbackSearchUrl,
        };
      }

      if (errorMessage.toLowerCase().includes("quota")) {
        return {
          resolutionStatus: "unresolved",
          resolutionReason: "quota_limited",
          message: errorMessage,
          fallbackSearchUrl,
        };
      }

      return {
        resolutionStatus: "unresolved",
        resolutionReason: "provider_error",
        message: "YouTube search failed for this track.",
        fallbackSearchUrl,
      };
    }

    const matchedCandidate = this.selectBestCandidate(candidates, request);

    if (!matchedCandidate) {
      return {
        resolutionStatus: "unresolved",
        resolutionReason: "no_match",
        fallbackSearchUrl,
      };
    }

    return {
      resolutionStatus: "matched",
      matchedCandidate,
      youtubeVideoId: matchedCandidate.videoId,
      youtubeUrl: `https://www.youtube.com/watch?v=${matchedCandidate.videoId}`,
      fallbackSearchUrl,
    };
  }

  private buildCacheKey(request: YouTubeSearchRequest): string {
    return `${request.artist.trim().toLowerCase()}|${request.title
      .trim()
      .toLowerCase()}|${request.maxResults ?? ""}`;
  }

  private buildFallbackSearchUrl(
    request: Pick<YouTubeSearchRequest, "artist" | "title">,
  ): string {
    const query = `${request.artist} ${request.title}`.trim();
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  }

  private isQuotaOrRateLimitError(error: unknown): boolean {
    if (!(error instanceof Error)) {
      return false;
    }

    const message = error.message.toLowerCase();
    return message.includes("quota") || message.includes("rate limit");
  }
}
