import { z, type ZodIssue } from "zod";

import { playlistSchema } from "./playlist.schema";
import { generatedTrackSchema } from "./track.schema";

export const playlistGenerationRequestSchema = z.object({
  prompt: z.string().trim().min(1).max(2000),
});

export const generatedPlaylistSchema = z.object({
  title: z.string().trim().min(1),
  tracks: z.array(generatedTrackSchema),
});

export const playlistGenerationResponseSchema = z.object({
  playlist: playlistSchema,
});

function mapValidationIssues(issues: ZodIssue[]): string[] {
  return issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "root"; 
    return `${path}: ${issue.message}`;
  });
}

export function parsePlaylistGenerationRequest(input: unknown) {
  const parsed = playlistGenerationRequestSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false as const, errors: mapValidationIssues(parsed.error.issues) };
  }

  return { success: true as const, data: parsed.data };
}

export function parseGeneratedPlaylist(input: unknown) {
  const parsed = generatedPlaylistSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false as const, errors: mapValidationIssues(parsed.error.issues) };
  }

  return { success: true as const, data: parsed.data };
}
