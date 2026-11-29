import { getServerEnv } from "./env";

export interface YouTubeConfig {
  apiKey: string;
  maxTrackSearchesPerPlaylist: number;
}

const DEFAULT_TRACK_SEARCH_CAP = 12;

export function getYouTubeConfig(): YouTubeConfig {
  const { YOUTUBE_API_KEY } = getServerEnv();

  return {
    apiKey: YOUTUBE_API_KEY,
    maxTrackSearchesPerPlaylist: DEFAULT_TRACK_SEARCH_CAP,
  };
}
