"use client";

import { Button } from "@/components/ui/Button";
import type { YouTubePlaybackMode } from "@/types";

interface PlayerControlsProps {
  playbackMode: YouTubePlaybackMode;
  onTogglePlayPause: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
}

export function PlayerControls({
  playbackMode,
  onTogglePlayPause,
  onNext,
  onPrevious,
}: PlayerControlsProps) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Button
        type="button"
        variant="ghost"
        onClick={onPrevious}
        disabled={!onPrevious}
      >
        Previous
      </Button>
      <Button
        type="button"
        variant="primary"
        onClick={onTogglePlayPause}
      >
        {playbackMode === "playing" ? "Pause" : "Play"}
      </Button>
      <Button
        type="button"
        variant="ghost"
        onClick={onNext}
        disabled={!onNext}
      >
        Next
      </Button>
    </div>
  );
}
