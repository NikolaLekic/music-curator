import type { Track } from "@/types";
import { TrackItem } from "./TrackItem";

interface TrackListProps {
  tracks: Track[];
  selectedTrackId: string | null;
  onSelectTrack: (trackId: string) => void;
  onRemoveTrack: (trackId: string) => void;
}

export function TrackList({
  tracks,
  selectedTrackId,
  onSelectTrack,
  onRemoveTrack,
}: TrackListProps) {
  const shouldScroll = tracks.length > 6;

  return (
    <div
      className={`mt-4 ${
        shouldScroll ? "track-list-scroll max-h-[56rem] overflow-y-auto pr-2 pt-2" : "pt-2"
      }`}
    >
      <ul className="space-y-3">
        {tracks.map((track, index) => (
          <TrackItem
            key={track.id}
            track={track}
            index={index}
            isSelected={track.id === selectedTrackId}
            onSelectTrack={onSelectTrack}
            onRemoveTrack={onRemoveTrack}
          />
        ))}
      </ul>
    </div>
  );
}
