import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { Track } from "@/types";

interface TrackItemProps {
  track: Track;
  index: number;
  isSelected: boolean;
  onSelectTrack: (trackId: string) => void;
  onRemoveTrack: (trackId: string) => void;
}

function formatDuration(durationSeconds: number): string {
  return `${Math.floor(durationSeconds / 60)}:${(durationSeconds % 60).toString().padStart(2, "0")}`;
}

export function TrackItem({
  track,
  index,
  isSelected,
  onSelectTrack,
  onRemoveTrack,
}: TrackItemProps) {
  return (
    <li
      className={`track-item surface-muted p-4 ${
        isSelected ? "track-item-selected bg-[var(--surface-strong)]" : ""
      }`}
    >
      <button
        type="button"
        onClick={() => onSelectTrack(track.id)}
        aria-pressed={isSelected}
        className="track-select-button w-full cursor-pointer bg-transparent text-left"
      >
        <strong>
          {index + 1}. {track.artist} — {track.title}
        </strong>
      </button>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <Badge variant={isSelected ? "accent" : "default"}>
          {isSelected ? "Selected" : "Idle"}
        </Badge>
        {track.album && <Badge>{track.album}</Badge>}
        {typeof track.releaseYear === "number" && <Badge>{track.releaseYear}</Badge>}
        {typeof track.durationSeconds === "number" && (
          <Badge>{formatDuration(track.durationSeconds)}</Badge>
        )}
      </div>

      <div className="mt-3">
        <Button
          type="button"
          variant="danger"
          onClick={() => onRemoveTrack(track.id)}
          aria-label={`Remove ${track.artist} — ${track.title}`}
        >
          Remove track
        </Button>
      </div>
    </li>
  );
}
