export type TrackStatus = "active" | "removed";

export interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string;
  releaseYear?: number;
  durationSeconds?: number;
  youtubeVideoId?: string;
  youtubeUrl?: string;
  youtubeSearchFallbackUrl?: string;
  youtubeResolutionStatus?: "matched" | "unresolved";
  status: TrackStatus;
  position: number;
}
