"use server";

import { parsePlaylistGenerationRequest } from "@/lib/schemas/generation.schema";
import { applyYouTubeResolutionToTrack } from "@/services/playlist/applyYouTubeResolutionToTrack";
import { getAIProvider } from "@/services/ai/provider";
import { YouTubeService } from "@/services/youtube/YouTubeService";
import type { NormalizedGeneratedPlaylist, YouTubeTrackResolution } from "@/types";

type AskGeminiResult =
  | {
      success: true;
      text: string;
      playlist: NormalizedGeneratedPlaylist;
    }
  | {
      success: false;
      error: string;
    };

const NUMBER_WORD_TO_VALUE: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

function parseRequestedTrackCount(prompt: string): number | undefined {
  const normalizedPrompt = prompt.toLowerCase().trim();
  const pluralListIntent = /\b(songs|tracks|playlist|list|mix|top|best|recommendations)\b/.test(
    normalizedPrompt,
  );

  const explicitNumericCount = normalizedPrompt.match(
    /\b(\d{1,2})\s+(songs?|tracks?)\b/,
  );
  if (explicitNumericCount) {
    const value = Number(explicitNumericCount[1]);
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  const explicitWordCount = normalizedPrompt.match(
    /\b(one|two|three|four|five|six|seven|eight|nine|ten)\s+(songs?|tracks?)\b/,
  );
  if (explicitWordCount) {
    return NUMBER_WORD_TO_VALUE[explicitWordCount[1]];
  }

  const singularSongIntent =
    /\b(a|one|single)\s+(song|track)\b/.test(normalizedPrompt) ||
    (/\bsong\b/.test(normalizedPrompt) && !/\bsongs\b/.test(normalizedPrompt)) ||
    (/\btrack\b/.test(normalizedPrompt) && !/\btracks\b/.test(normalizedPrompt));

  if (singularSongIntent) {
    return 1;
  }

  if (!pluralListIntent) {
    return 1;
  }

  return undefined;
}

function getNoPlayableTracksErrorMessage(
  resolutions: YouTubeTrackResolution[],
): string {
  const reasons = resolutions.map((resolution) => resolution.resolutionReason);

  if (reasons.includes("quota_limited")) {
    return "YouTube quota is currently limited. Please try again later.";
  }

  if (reasons.includes("rate_limited")) {
    return "YouTube rate limit reached. Please try again later.";
  }

  if (reasons.includes("search_cap_reached")) {
    return "Track search cap reached for this request. Try requesting fewer songs.";
  }

  if (reasons.includes("provider_error")) {
    return "YouTube search is temporarily unavailable. Please try again.";
  }

  return "No playable YouTube matches were found. Try a more specific prompt.";
}

function toUserSafeErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return "Failed to generate playlist. Please try again.";
  }

  const message = error.message.trim();

  if (
    message.startsWith("Invalid server environment configuration.") ||
    message.startsWith("Invalid request.") ||
    message.startsWith("Gemini request timed out.") ||
    message.startsWith("Gemini rate limit reached.") ||
    message.startsWith("Configured Gemini model is unavailable.") ||
    message.startsWith("Gemini authentication failed.")
  ) {
    return message;
  }

  if (
    message.startsWith("Gemini returned an empty response.") ||
    message.startsWith("Gemini returned invalid JSON output.") ||
    message.startsWith("Gemini returned invalid playlist shape.")
  ) {
    return "AI response format was invalid. Please try again.";
  }

  return "Failed to generate playlist. Please try again.";
}

export async function askGemini(promptText: string): Promise<AskGeminiResult> {
  try {
    const parsedRequest = parsePlaylistGenerationRequest({ prompt: promptText });
    if (!parsedRequest.success) {
      return {
        success: false,
        error: `Invalid request. ${parsedRequest.errors.join("; ")}`,
      };
    }

    const provider = getAIProvider();
    const generatedPlaylist = await provider.generatePlaylist(parsedRequest.data);
    const requestedTrackCount = parseRequestedTrackCount(parsedRequest.data.prompt);
    const tracksToResolve =
      typeof requestedTrackCount === "number"
        ? generatedPlaylist.tracks.slice(0, requestedTrackCount)
        : generatedPlaylist.tracks;
    const youtubeService = new YouTubeService();
    const resolutionResults = await Promise.all(
      tracksToResolve.map(async (track) => {
        const resolution = await youtubeService.resolveTrack({
          artist: track.artist,
          title: track.title,
        });

        return {
          resolution,
          track: applyYouTubeResolutionToTrack(track, resolution),
        };
      }),
    );
    const playableResolvedTracks = resolutionResults
      .map((result) => result.track)
      .filter((track) => Boolean(track.youtubeVideoId))
      .map((track, index) => ({
        ...track,
        position: index,
      }));

    if (tracksToResolve.length > 0 && playableResolvedTracks.length === 0) {
      return {
        success: false,
        error: getNoPlayableTracksErrorMessage(
          resolutionResults.map((result) => result.resolution),
        ),
      };
    }

    const resolvedPlaylist: NormalizedGeneratedPlaylist = {
      ...generatedPlaylist,
      tracks: playableResolvedTracks,
    };

    return {
      success: true,
      playlist: resolvedPlaylist,
      text: JSON.stringify(resolvedPlaylist, null, 2),
    };
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      success: false,
      error: toUserSafeErrorMessage(error),
    };
  }
}
