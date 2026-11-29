export interface YouTubeSearchRequest {
  artist: string;
  title: string;
  maxResults?: number;
}

export interface YouTubeVideoCandidate {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl?: string;
}

export interface YouTubeSearchResponse {
  candidates: YouTubeVideoCandidate[];
}

export interface YouTubeTrackResolution {
  resolutionStatus: "matched" | "unresolved";
  resolutionReason?:
    | "no_match"
    | "quota_limited"
    | "rate_limited"
    | "search_cap_reached"
    | "provider_error";
  message?: string;
  youtubeVideoId?: string;
  youtubeUrl?: string;
  fallbackSearchUrl?: string;
  matchedCandidate?: YouTubeVideoCandidate;
}
