import type { NormalizedGeneratedPlaylist } from "@/types";

function getActiveTracks(playlist: NormalizedGeneratedPlaylist) {
  return playlist.tracks
    .filter((track) => track.status === "active")
    .sort((a, b) => a.position - b.position);
}

function getNextSelectedTrackId(
  playlist: NormalizedGeneratedPlaylist,
  removedTrackId: string,
  currentSelectedTrackId: string | null,
): string | null {
  const activeTracks = getActiveTracks(playlist);
  if (activeTracks.length === 0) {
    return null;
  }

  if (currentSelectedTrackId && currentSelectedTrackId !== removedTrackId) {
    const selectedStillActive = activeTracks.some(
      (track) => track.id === currentSelectedTrackId,
    );
    if (selectedStillActive) {
      return currentSelectedTrackId;
    }
  }

  const removedTrack = playlist.tracks.find((track) => track.id === removedTrackId);
  if (!removedTrack) {
    return activeTracks[0].id;
  }

  const nextTrack = activeTracks.find((track) => track.position > removedTrack.position);
  return nextTrack ? nextTrack.id : activeTracks[0].id;
}

export function removeTrackFromPlaylist(
  playlist: NormalizedGeneratedPlaylist,
  trackId: string,
  currentSelectedTrackId: string | null,
) {
  const targetTrack = playlist.tracks.find((track) => track.id === trackId);
  if (!targetTrack || targetTrack.status === "removed") {
    return {
      playlist,
      selectedTrackId: currentSelectedTrackId,
    };
  }

  const updatedPlaylist: NormalizedGeneratedPlaylist = {
    ...playlist,
    tracks: playlist.tracks.map((track) =>
      track.id === trackId ? { ...track, status: "removed" } : track,
    ),
  };

  return {
    playlist: updatedPlaylist,
    selectedTrackId: getNextSelectedTrackId(
      updatedPlaylist,
      trackId,
      currentSelectedTrackId,
    ),
  };
}
