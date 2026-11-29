import { getServerEnv } from "./env";

export type AIProviderName = "gemini";

export interface AIProviderConfig {
  provider: AIProviderName;
  model: string;
}

export function getAIProviderConfig(): AIProviderConfig {
  const env = getServerEnv();

  return {
    provider: "gemini",
    model: env.GEMINI_MODEL,
  };
}
