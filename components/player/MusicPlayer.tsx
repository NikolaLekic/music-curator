"use client";

import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import {
  getNextPlayableTrack,
  getPreviousPlayableTrack,
} from "@/services/playlist/queue";
import { useYouTubePlayer } from "@/hooks/useYouTubePlayer";
import type { Track } from "@/types";
import { PlayerControls } from "./PlayerControls";

interface MusicPlayerProps {
  selectedVideoId?: string;
  tracks?: Track[];
  currentTrackId?: string;
  onSelectTrack?: (trackId: string) => void;
  onQueueEnd?: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
}

export function MusicPlayer({
  selectedVideoId,
  tracks,
  currentTrackId,
  onSelectTrack,
  onQueueEnd,
  onNext,
  onPrevious,
}: MusicPlayerProps) {
  const {
    mountRef,
    playbackState,
    playbackMode,
    togglePlayPause,
    error,
    fallbackUrl,
  } = useYouTubePlayer(selectedVideoId, {
    tracks,
    currentTrackId,
    onSelectTrack,
    onQueueEnd,
  });

  function handleNext() {
    if (onNext) {
      onNext();
      return;
    }

    if (!tracks || !currentTrackId || !onSelectTrack) {
      return;
    }

    const nextTrack = getNextPlayableTrack(tracks, currentTrackId);
    if (nextTrack) {
      onSelectTrack(nextTrack.id);
    } else {
      onQueueEnd?.();
    }
  }

  function handlePrevious() {
    if (onPrevious) {
      onPrevious();
      return;
    }

    if (!tracks || !currentTrackId || !onSelectTrack) {
      return;
    }

    const previousTrack = getPreviousPlayableTrack(tracks, currentTrackId);
    if (previousTrack) {
      onSelectTrack(previousTrack.id);
    }
  }

  const canNavigateTracks =
    Boolean(onSelectTrack && tracks && currentTrackId) ||
    Boolean(onNext || onPrevious);

  return (
    <section className="surface-muted p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Badge variant="accent">Player</Badge>
        <Badge>{playbackMode === "playing" ? "Now playing" : "Paused"}</Badge>
      </div>
      <div ref={mountRef} className="overflow-hidden rounded-[10px] border border-[var(--border)]" />
      <PlayerControls
        playbackMode={playbackMode}
        onTogglePlayPause={togglePlayPause}
        onNext={canNavigateTracks ? handleNext : undefined}
        onPrevious={canNavigateTracks ? handlePrevious : undefined}
      />
      {!selectedVideoId && (
        <div className="mt-3">
          <Alert title="No track selected" variant="info">
            <p>Select a track with a playable YouTube video to start playback.</p>
          </Alert>
        </div>
      )}
      {playbackState === "idle" && (
        <p className="mt-3 text-sm text-[var(--text-secondary)]">Loading YouTube player…</p>
      )}
      {error && (
        <div className="mt-3">
          <Alert title="Playback issue" variant="error">
            <p>{error}</p>
          </Alert>
        </div>
      )}
      {fallbackUrl && (
        <div className="mt-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-3 text-sm">
          <p className="text-[var(--text-secondary)]">
            If playback fails in-app, continue directly on YouTube.
          </p>
          <a
            href={fallbackUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-block font-medium text-[var(--accent)] hover:underline"
          >
            Open on YouTube
          </a>
        </div>
      )}
    </section>
  );
}
