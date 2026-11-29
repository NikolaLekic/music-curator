import { ZodError } from "zod";

import { type ServerEnv, serverEnvSchema } from "@/lib/schemas/env.schema";

let cachedEnv: ServerEnv | undefined;

function formatEnvError(error: ZodError): string {
  const details = error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");

  return `Invalid server environment configuration. ${details}`;
}

export function getServerEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse({
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL,
    YOUTUBE_API_KEY: process.env.YOUTUBE_API_KEY,
  });

  if (!parsed.success) {
    throw new Error(formatEnvError(parsed.error));
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}
