import type { Playlist } from "./playlist";
import type { Track } from "./track";

export interface PlaylistGenerationRequest {
  prompt: string;
}

export interface GeneratedTrack {
  title: string;
  artist: string;
  album?: string;
  releaseYear?: number;
  durationSeconds?: number;
}

export interface GeneratedPlaylist {
  title: string;
  tracks: GeneratedTrack[];
}

export type NormalizedGeneratedTrack = Track;

export interface NormalizedGeneratedPlaylist {
  title: string;
  tracks: NormalizedGeneratedTrack[];
}

export interface PlaylistGenerationResponse {
  playlist: Playlist;
}
