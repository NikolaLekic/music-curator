export interface YouTubePlayer {
  loadVideoById(videoId: string): void;
  playVideo(): void;
  pauseVideo(): void;
  destroy(): void;
}

export interface YouTubePlayerNamespace {
  Player: new (element: HTMLElement, options: Record<string, unknown>) => YouTubePlayer;
}

export type YouTubePlaybackState = "idle" | "ready" | "error";
export type YouTubePlaybackMode = "playing" | "paused";
