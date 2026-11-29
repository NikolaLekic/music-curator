import type { Track, YouTubeTrackResolution } from "@/types";

export function applyYouTubeResolutionToTrack(
  track: Track,
  resolution: YouTubeTrackResolution,
): Track {
  const nextTrack: Track = {
    ...track,
    youtubeResolutionStatus: resolution.resolutionStatus,
    youtubeSearchFallbackUrl: resolution.fallbackSearchUrl,
  };

  if (
    resolution.resolutionStatus === "matched" &&
    resolution.youtubeVideoId &&
    resolution.youtubeUrl
  ) {
    nextTrack.youtubeVideoId = resolution.youtubeVideoId;
    nextTrack.youtubeUrl = resolution.youtubeUrl;
    return nextTrack;
  };

  delete nextTrack.youtubeVideoId;
  delete nextTrack.youtubeUrl;
  return nextTrack;
}
