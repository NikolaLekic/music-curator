"use client";

import { useEffect, useRef, useState } from "react";
import { MusicPlayer } from "@/components/player/MusicPlayer";
import { TrackList } from "@/components/playlist/TrackList";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { removeTrackFromPlaylist } from "@/services/playlist/removeTrackFromPlaylist";
import type { NormalizedGeneratedPlaylist } from "@/types";
import { askGemini } from "./actions";

type BrowserSpeechRecognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult:
    | ((event: {
        results: ArrayLike<ArrayLike<{ transcript: string }>>;
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type BrowserWindowWithSpeech = Window & {
  SpeechRecognition?: new () => BrowserSpeechRecognition;
  webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
};

type ThemeMode = "light" | "dark";

function getDocumentThemeMode(): ThemeMode {
  if (typeof window === "undefined") {
    return "light";
  }

  const htmlTheme = document.documentElement.getAttribute("data-theme");
  if (htmlTheme === "dark" || htmlTheme === "light") {
    return htmlTheme;
  }

  return "light";
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [playlist, setPlaylist] = useState<NormalizedGeneratedPlaylist | null>(
    null,
  );
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [themeMode, setThemeMode] = useState<ThemeMode>(getDocumentThemeMode);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      const voiceWindow = window as BrowserWindowWithSpeech;
      const Recognition =
        voiceWindow.SpeechRecognition || voiceWindow.webkitSpeechRecognition;
      setVoiceSupported(Boolean(Recognition));
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", themeMode);
  }, [themeMode]);

  async function toggleTheme() {
    const nextTheme: ThemeMode = themeMode === "dark" ? "light" : "dark";
    try {
      const response = await fetch("/api/theme", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ theme: nextTheme }),
      });

      if (!response.ok) {
        setError("Failed to save theme preference. Please try again.");
        return;
      }

      document.documentElement.setAttribute("data-theme", nextTheme);
      setThemeMode(nextTheme);
    } catch {
      setError("Failed to save theme preference. Please try again.");
    }
  }

  function pickInitialTrackId(
    nextPlaylist: NormalizedGeneratedPlaylist,
  ): string | null {
    const activeTracks = nextPlaylist.tracks
      .filter((track) => track.status === "active")
      .sort((a, b) => a.position - b.position);

    const firstPlayableTrack = activeTracks.find((track) =>
      Boolean(track.youtubeVideoId),
    );
    if (firstPlayableTrack) {
      return firstPlayableTrack.id;
    }

    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) {
      return;
    }

    setLoading(true);
    setError(null);
    setResponse("");
    setPlaylist(null);
    setSelectedTrackId(null);

    try {
      const result = await askGemini(prompt);

      if (result.success) {
        setResponse(result.text || "Response from Gemini.");
        setPlaylist(result.playlist);
        setSelectedTrackId(pickInitialTrackId(result.playlist));
      } else {
        setError(result.error || "Unknown error from Gemini.");
      }
    } catch (cause) {
      console.error("Error calling askGemini:", cause);
      setError("Unexpected error while contacting Gemini. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function toggleVoiceInput() {
    if (!voiceSupported) {
      setError("Voice input is not supported in this browser.");
      return;
    }

    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const voiceWindow = window as BrowserWindowWithSpeech;
    const Recognition =
      voiceWindow.SpeechRecognition || voiceWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setError("Voice input is not supported in this browser.");
      return;
    }

    const recognition = new Recognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim() ?? "";
      if (!transcript) {
        return;
      }

      setPrompt((currentPrompt) =>
        currentPrompt ? `${currentPrompt} ${transcript}` : transcript,
      );
    };
    recognition.onerror = () => {
      setError("Voice input failed. Please try again.");
    };
    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    setError(null);
    setIsRecording(true);
    recognition.start();
  }

  function handleRemoveTrack(trackId: string) {
    if (!playlist) {
      return;
    }

    const nextState = removeTrackFromPlaylist(
      playlist,
      trackId,
      selectedTrackId,
    );
    setPlaylist(nextState.playlist);
    setSelectedTrackId(nextState.selectedTrackId);
  }

  const activeTracks =
    playlist?.tracks
      .filter((track) => track.status === "active")
      .sort((a, b) => a.position - b.position) ?? [];
  const playableTracks = activeTracks.filter((track) =>
    Boolean(track.youtubeVideoId),
  );
  const selectedTrack =
    playableTracks.find((track) => track.id === selectedTrackId) ?? null;
  const hasNoGeneratedTracks = Boolean(
    playlist && playlist.tracks.length === 0,
  );
  const isConfigurationError = Boolean(
    error?.startsWith("Invalid server environment configuration."),
  );
  const trimmedPromptLength = prompt.trim().length;

  return (
    <main className="app-shell">
      <header className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold text-[var(--text-primary)] md:text-4xl">
            Music Curator
          </h1>
          <Button
            type="button"
            variant="ghost"
            onClick={toggleTheme}
            aria-label={`Switch theme`}
          >
            Toggle theme
          </Button>
        </div>
        <p className="mt-2 text-sm text-[var(--text-secondary)] md:text-base">
          Generate playable YouTube-backed playlists from a single prompt.
        </p>
      </header>

      <Card
        title="Create playlist"
        subtitle="Describe a song or ask for a list. We resolve only playable matches."
      >
        <form onSubmit={handleSubmit}>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Try top 3 songs from your favorite artist"
            aria-label="Prompt input"
            rows={3}
            className="field mt-1"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? "Thinking..." : "Ask AI"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={toggleVoiceInput}
              disabled={!voiceSupported || loading}
            >
              {isRecording ? "Stop Voice" : "Use Voice"}
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            <Badge>{trimmedPromptLength} chars</Badge>
            <Badge variant={voiceSupported ? "accent" : "warning"}>
              {voiceSupported ? "Voice ready" : "Voice unsupported"}
            </Badge>
            <span>Tip: use “top 3 ... songs” for list generation.</span>
          </div>
        </form>
      </Card>

      {loading && (
        <div className="mt-5">
          <Alert title="Generating playlist" variant="info">
            <p>
              Working on your prompt and resolving playable YouTube matches.
            </p>
          </Alert>
        </div>
      )}

      {error && (
        <div className="mt-5">
          <Alert
            title={isConfigurationError ? "Configuration error" : "Error"}
            variant="error"
          >
            <p>{error}</p>
            {isConfigurationError && (
              <p className="mt-2">
                Add missing server API keys in .env.local, then restart the app.
              </p>
            )}
          </Alert>
        </div>
      )}

      {playlist && (
        <div className="mt-5">
          <Card title="Playlist" subtitle={playlist.title}>
            <div className="mb-3 flex flex-wrap gap-2">
              <Badge variant="accent">
                {playableTracks.length} playable tracks
              </Badge>
            </div>

            {hasNoGeneratedTracks && (
              <Alert title="No tracks generated" variant="info">
                <p>Try a more specific prompt.</p>
              </Alert>
            )}

            {playableTracks.length > 0 && (
              <div className="mt-4">
                <MusicPlayer
                  selectedVideoId={selectedTrack?.youtubeVideoId}
                  tracks={playableTracks}
                  currentTrackId={selectedTrackId ?? undefined}
                  onSelectTrack={setSelectedTrackId}
                  onQueueEnd={() => setSelectedTrackId(null)}
                />
              </div>
            )}

            {selectedTrack && (
              <p
                className="mt-3 text-sm text-[var(--text-secondary)]"
                aria-live="polite"
              >
                Current track:{" "}
                <span className="font-medium text-[var(--text-primary)]">
                  {selectedTrack.artist} — {selectedTrack.title}
                </span>
              </p>
            )}

            {playableTracks.length === 0 ? (
              <Alert title="No playable tracks" variant="info">
                <p>
                  {playlist.tracks.length > 0
                    ? "No playable tracks are available for this request."
                    : "No active tracks available."}
                </p>
              </Alert>
            ) : (
              <TrackList
                tracks={playableTracks}
                selectedTrackId={selectedTrackId}
                onSelectTrack={setSelectedTrackId}
                onRemoveTrack={handleRemoveTrack}
              />
            )}
          </Card>
        </div>
      )}

      {response && !error && (
        <div className="mt-5">
          <Card title="Generation output">
            <div className="surface-muted p-3 text-sm text-[var(--text-secondary)]">
              <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-6">
                {response}
              </pre>
            </div>
          </Card>
        </div>
      )}
    </main>
  );
}
