import type { YouTubeSearchRequest, YouTubeVideoCandidate } from "@/types";

export interface YouTubeProvider {
  searchVideos(request: YouTubeSearchRequest): Promise<YouTubeVideoCandidate[]>;
}
