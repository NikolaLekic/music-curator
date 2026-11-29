import { z } from "zod";

export const trackStatusSchema = z.enum(["active", "removed"]);

export const generatedTrackSchema = z.object({
  title: z.string().trim().min(1),
  artist: z.string().trim().min(1),
  album: z.string().trim().min(1).optional(),
  releaseYear: z.number().int().min(1900).max(2100).optional(),
  durationSeconds: z.number().int().min(1).max(60 * 60 * 3).optional(),
});

export const trackSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  artist: z.string().trim().min(1),
  album: z.string().trim().min(1).optional(),
  releaseYear: z.number().int().min(1900).max(2100).optional(),
  durationSeconds: z.number().int().min(1).max(60 * 60 * 3).optional(),
  youtubeVideoId: z.string().trim().min(1).optional(),
  youtubeUrl: z.string().trim().url().optional(),
  youtubeSearchFallbackUrl: z.string().trim().url().optional(),
  youtubeResolutionStatus: z.enum(["matched", "unresolved"]).optional(),
  status: trackStatusSchema,
  position: z.number().int().min(0),
});
