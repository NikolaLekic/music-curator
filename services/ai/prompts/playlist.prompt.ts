import type { PlaylistGenerationRequest } from "@/types";

export function buildPlaylistGenerationPrompt(
  request: PlaylistGenerationRequest,
): string {
  return [
    "You are a music curator assistant.",
    "Return only valid JSON with no markdown, no code fences, and no extra keys.",
    "Output schema:",
    '{ "title": string, "tracks": [{ "title": string, "artist": string, "album"?: string, "releaseYear"?: number, "durationSeconds"?: number }] }',
    "Rules:",
    "- Respect exclusions if the user asks to exclude artists or songs.",
    "- Respect duration targets if the user requests a specific total duration.",
    "- Respect style constraints (genre, mood, era, mainstream/underground preference).",
    "- Prefer musically coherent sequencing.",
    `User request: ${request.prompt}`,
  ].join("\n");
}
