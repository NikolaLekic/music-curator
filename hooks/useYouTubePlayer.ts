"use client";

import { useEffect, useRef, useState } from "react";

import type {
  Track,
  YouTubePlaybackMode,
  YouTubePlaybackState,
  YouTubePlayer,
  YouTubePlayerNamespace,
} from "@/types";
import {
  getNextPlayableTrack,
  getTrackById,
  isTrackPlayable,
} from "@/services/playlist/queue";

type YouTubeWindow = Window & {
  YT?: YouTubePlayerNamespace;
  onYouTubeIframeAPIReady?: () => void;
};

let youtubeApiPromise: Promise<YouTubePlayerNamespace> | undefined;
const YOUTUBE_VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

interface QueuePlaybackOptions {
  tracks?: Track[];
  currentTrackId?: string;
  onSelectTrack?: (trackId: string) => void;
  onQueueEnd?: () => void;
}

function getFallbackUrlForSelection(options?: QueuePlaybackOptions): string | null {
  if (!options?.tracks || !options.currentTrackId) {
    return null;
  }

  const currentTrack = options.tracks.find(
    (track) => track.id === options.currentTrackId,
  );
  if (!currentTrack) {
    return null;
  }

  return currentTrack.youtubeUrl ?? currentTrack.youtubeSearchFallbackUrl ?? null;
}

function mapYouTubePlayerErrorMessage(errorCode?: number): string {
  switch (errorCode) {
    case 2:
      return "The selected YouTube video could not be played due to an invalid request.";
    case 5:
      return "This video cannot be played in the HTML5 player.";
    case 100:
      return "This video is unavailable or has been removed from YouTube.";
    case 101:
    case 150:
      return "This video is not allowed to be embedded. Open it on YouTube.";
    default:
      return "YouTube player reported a playback error.";
  }
}

function isValidYouTubeVideoId(videoId?: string): videoId is string {
  if (!videoId) {
    return false;
  }

  return YOUTUBE_VIDEO_ID_REGEX.test(videoId);
}

function loadYouTubeIframeApi(): Promise<YouTubePlayerNamespace> {
  if (youtubeApiPromise) {
    return youtubeApiPromise;
  }

  youtubeApiPromise = new Promise<YouTubePlayerNamespace>((resolve, reject) => {
    const win = window as YouTubeWindow;
    if (win.YT?.Player) {
      resolve(win.YT);
      return;
    }

    const existingScript = document.getElementById("youtube-iframe-api");
    if (!existingScript) {
      const script = document.createElement("script");
      script.id = "youtube-iframe-api";
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => reject(new Error("Failed to load YouTube IFrame API."));
      document.body.appendChild(script);
    }

    const previousReadyHandler = win.onYouTubeIframeAPIReady;
    win.onYouTubeIframeAPIReady = () => {
      previousReadyHandler?.();
      if (!win.YT?.Player) {
        reject(new Error("YouTube IFrame API loaded without Player constructor."));
        return;
      }

      resolve(win.YT);
    };
  });

  return youtubeApiPromise;
}

export function useYouTubePlayer(
  selectedVideoId?: string,
  options?: QueuePlaybackOptions,
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const currentVideoIdRef = useRef<string | undefined>(undefined);
  const latestSelectedVideoIdRef = useRef<string | undefined>(selectedVideoId);
  const latestOptionsRef = useRef<QueuePlaybackOptions | undefined>(options);
  const [playbackState, setPlaybackState] = useState<YouTubePlaybackState>("idle");
  const [playbackMode, setPlaybackMode] = useState<YouTubePlaybackMode>("paused");
  const [error, setError] = useState<string | null>(null);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const validSelectedVideoId = isValidYouTubeVideoId(selectedVideoId)
    ? selectedVideoId
    : undefined;

  useEffect(() => {
    latestSelectedVideoIdRef.current = selectedVideoId;
  }, [selectedVideoId]);

  useEffect(() => {
    latestOptionsRef.current = options;
  }, [options]);

  useEffect(() => {
    if (!options?.tracks || !options.currentTrackId || !options.onSelectTrack) {
      return;
    }

    const currentTrack = getTrackById(options.tracks, options.currentTrackId);
    if (isTrackPlayable(currentTrack)) {
      return;
    }

    const nextTrack = getNextPlayableTrack(options.tracks, options.currentTrackId);
    if (nextTrack) {
      options.onSelectTrack(nextTrack.id);
      return;
    }

    options.onQueueEnd?.();
  }, [options]);

  function advanceToNextTrack(options?: { notifyQueueEnd?: boolean }): boolean {
    const queueOptions = latestOptionsRef.current;
    if (!queueOptions?.tracks || !queueOptions.currentTrackId || !queueOptions.onSelectTrack) {
      return false;
    }

    const nextTrack = getNextPlayableTrack(
      queueOptions.tracks,
      queueOptions.currentTrackId,
    );

    if (!nextTrack) {
      if (options?.notifyQueueEnd ?? true) {
        queueOptions.onQueueEnd?.();
      }
      return false;
    }

    queueOptions.onSelectTrack(nextTrack.id);
    return true;
  }

  function getCurrentTrackFallbackUrl(): string | null {
    const queueOptions = latestOptionsRef.current;
    if (!queueOptions?.tracks || !queueOptions.currentTrackId) {
      return null;
    }

    const currentTrack = queueOptions.tracks.find(
      (track) => track.id === queueOptions.currentTrackId,
    );

    if (!currentTrack) {
      return null;
    }

    return (
      currentTrack.youtubeUrl ??
      currentTrack.youtubeSearchFallbackUrl ??
      null
    );
  }

  useEffect(() => {
    let mounted = true;

    loadYouTubeIframeApi()
      .then((yt) => {
        if (!mounted || playerRef.current || !mountRef.current) {
          return;
        }

        playerRef.current = new yt.Player(mountRef.current, {
          width: "100%",
          height: "360",
          videoId: isValidYouTubeVideoId(latestSelectedVideoIdRef.current)
            ? latestSelectedVideoIdRef.current
            : undefined,
          playerVars: {
            playsinline: 1,
          },
          events: {
            onReady: () => {
              if (!mounted) {
                return;
              }

              currentVideoIdRef.current = isValidYouTubeVideoId(
                latestSelectedVideoIdRef.current,
              )
                ? latestSelectedVideoIdRef.current
                : undefined;
              setPlaybackState("ready");
              setError(null);
              setFallbackUrl(null);
            },
            onStateChange: (event: { data?: number }) => {
              if (!mounted) {
                return;
              }

              if (event.data === 1) {
                setPlaybackMode("playing");
                return;
              }

              if (event.data === 2) {
                setPlaybackMode("paused");
                return;
              }

              if (event.data === 0) {
                setPlaybackMode("paused");
                advanceToNextTrack();
              }
            },
            onError: (event: { data?: number }) => {
              if (!mounted) {
                return;
              }

              if (advanceToNextTrack({ notifyQueueEnd: false })) {
                setError(null);
                setFallbackUrl(null);
                return;
              }

              setPlaybackState("error");
              const message = mapYouTubePlayerErrorMessage(event.data);
              setError(message);
              setFallbackUrl(getCurrentTrackFallbackUrl());
            },
          },
        });
      })
      .catch((cause) => {
        if (!mounted) {
          return;
        }

        setPlaybackState("error");
        setError(cause instanceof Error ? cause.message : "Failed to initialize YouTube player.");
      });

    return () => {
      mounted = false;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (
      playbackState === "idle" ||
      !playerRef.current ||
      !validSelectedVideoId ||
      currentVideoIdRef.current === validSelectedVideoId
    ) {
      return;
    }

    playerRef.current.loadVideoById(validSelectedVideoId);
    setPlaybackState("ready");
    currentVideoIdRef.current = validSelectedVideoId;
    setPlaybackMode("playing");
    setError(null);
    setFallbackUrl(null);
  }, [playbackState, validSelectedVideoId]);

  const hasInvalidVideoId = Boolean(selectedVideoId && !validSelectedVideoId);
  const derivedError = hasInvalidVideoId
    ? "The selected track has an invalid YouTube video id."
    : error;
  const derivedFallbackUrl = hasInvalidVideoId
    ? getFallbackUrlForSelection(options) ?? fallbackUrl
    : fallbackUrl;

  function play() {
    if (!playerRef.current || playbackState !== "ready") {
      return;
    }

    playerRef.current.playVideo();
    setPlaybackMode("playing");
  }

  function pause() {
    if (!playerRef.current || playbackState !== "ready") {
      return;
    }

    playerRef.current.pauseVideo();
    setPlaybackMode("paused");
  }

  function togglePlayPause() {
    if (playbackMode === "playing") {
      pause();
      return;
    }

    play();
  }

  return {
    mountRef,
    playbackState,
    playbackMode,
    play,
    pause,
    togglePlayPause,
    error: derivedError,
    fallbackUrl: derivedFallbackUrl,
  };
}
