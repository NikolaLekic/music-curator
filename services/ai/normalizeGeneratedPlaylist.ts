import type {
  GeneratedPlaylist,
  NormalizedGeneratedPlaylist,
} from "@/types";

export function normalizeGeneratedPlaylist(
  playlist: GeneratedPlaylist,
): NormalizedGeneratedPlaylist {
  return {
    title: playlist.title,
    tracks: playlist.tracks.map((track, index) => ({
      ...track,
      id: crypto.randomUUID(),
      status: "active",
      position: index,
    })),
  };
}
