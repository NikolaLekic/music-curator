import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const nonEmptyString = z.string().trim().min(1);
const youtubeApiKeySchema = nonEmptyString.regex(/^[A-Za-z0-9_-]{20,}$/, {
  message: "YOUTUBE_API_KEY format appears invalid.",
});

export const serverEnvSchema = z.object({
  GEMINI_API_KEY: nonEmptyString,
  GEMINI_MODEL: z.preprocess(
    emptyToUndefined,
    nonEmptyString.default("gemini-3.5-flash-lite"),
  ),
  YOUTUBE_API_KEY: z.preprocess(emptyToUndefined, youtubeApiKeySchema),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
