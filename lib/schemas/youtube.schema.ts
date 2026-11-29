import { z, type ZodIssue } from "zod";

const nonEmptyTrimmedString = z.string().trim().min(1);

export const youtubeSearchRequestSchema = z.object({
  artist: nonEmptyTrimmedString,
  title: nonEmptyTrimmedString,
  maxResults: z.number().int().min(1).max(10).optional(),
});

export const youtubeVideoCandidateSchema = z.object({
  videoId: nonEmptyTrimmedString,
  title: nonEmptyTrimmedString,
  channelTitle: nonEmptyTrimmedString,
  thumbnailUrl: z.string().trim().url().optional(),
});

export const youtubeSearchResponseSchema = z.object({
  candidates: z.array(youtubeVideoCandidateSchema),
});

function mapValidationIssues(issues: ZodIssue[]): string[] {
  return issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "root";
    return `${path}: ${issue.message}`;
  });
}

export function parseYouTubeSearchRequest(input: unknown) {
  const parsed = youtubeSearchRequestSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false as const,
      errors: mapValidationIssues(parsed.error.issues),
    };
  }

  return { success: true as const, data: parsed.data };
}
