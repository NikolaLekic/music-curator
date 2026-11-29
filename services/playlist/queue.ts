import type { Track } from "@/types";

function isPlayableTrack(track: Track): boolean {
  return track.status === "active" && Boolean(track.youtubeVideoId);
}

function sortTracksByPosition(tracks: Track[]): Track[] {
  return [...tracks].sort((a, b) => a.position - b.position);
}

export function getNextPlayableTrack(
  tracks: Track[],
  currentTrackId: string,
): Track | undefined {
  const orderedTracks = sortTracksByPosition(tracks);
  const currentIndex = orderedTracks.findIndex((track) => track.id === currentTrackId);

  if (currentIndex === -1) {
    return orderedTracks.find(isPlayableTrack);
  }

  for (let index = currentIndex + 1; index < orderedTracks.length; index += 1) {
    const track = orderedTracks[index];
    if (isPlayableTrack(track)) {
      return track;
    }
  }

  return undefined;
}

export function getPreviousPlayableTrack(
  tracks: Track[],
  currentTrackId: string,
): Track | undefined {
  const orderedTracks = sortTracksByPosition(tracks);
  const currentIndex = orderedTracks.findIndex((track) => track.id === currentTrackId);

  if (currentIndex === -1) {
    return orderedTracks.find(isPlayableTrack);
  }

  for (let index = currentIndex - 1; index >= 0; index -= 1) {
    const track = orderedTracks[index];
    if (isPlayableTrack(track)) {
      return track;
    }
  }

  return undefined;
}

export function getTrackById(
  tracks: Track[],
  trackId: string | undefined,
): Track | undefined {
  if (!trackId) {
    return undefined;
  }

  return tracks.find((track) => track.id === trackId);
}

export function isTrackPlayable(track: Track | undefined): boolean {
  if (!track) {
    return false;
  }

  return isPlayableTrack(track);
}
