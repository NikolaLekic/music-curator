import type { Track } from "./track";

export interface Playlist {
  id: string;
  title: string;
  originalPrompt: string;
  tracks: Track[];
  createdAt: string;
  updatedAt: string;
}
