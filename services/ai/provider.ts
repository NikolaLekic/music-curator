import { getAIProviderConfig } from "@/config/ai";

import type { AIProvider } from "./AIProvider";
import { GeminiProvider } from "./GeminiProvider";

let providerInstance: AIProvider | undefined;

export function getAIProvider(): AIProvider {
  if (providerInstance) {
    return providerInstance;
  }

  const config = getAIProviderConfig();

  switch (config.provider) {
    case "gemini":
      providerInstance = new GeminiProvider(config.model);
      return providerInstance;
    default:
      throw new Error(`Unsupported AI provider: ${config.provider}`);
  }
}
