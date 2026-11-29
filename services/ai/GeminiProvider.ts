import { GoogleGenAI } from "@google/genai";

import { getServerEnv } from "@/config/env";
import { parseGeneratedPlaylist } from "@/lib/schemas/generation.schema";
import type {
  NormalizedGeneratedPlaylist,
  PlaylistGenerationRequest,
} from "@/types";

import type { AIProvider } from "./AIProvider";
import { normalizeGeneratedPlaylist } from "./normalizeGeneratedPlaylist";
import { buildPlaylistGenerationPrompt } from "./prompts/playlist.prompt";

const REQUEST_TIMEOUT_MS = 30_000;

function extractJsonObject(text: string): string {
  const trimmed = text.trim();

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1 || firstBrace >= lastBrace) {
    return trimmed;
  }

  return trimmed.slice(firstBrace, lastBrace + 1);
}

function mapGeminiError(error: unknown): Error {
  if (!(error instanceof Error)) {
    return new Error("Failed to contact Gemini.");
  }

  const message = error.message.toLowerCase();

  if (
    message.includes("timeout") ||
    message.includes("timed out") ||
    message.includes("abort")
  ) {
    return new Error("Gemini request timed out. Please try again.");
  }

  if (
    message.includes("rate") ||
    message.includes("quota") ||
    message.includes("429")
  ) {
    return new Error("Gemini rate limit reached. Please try again later.");
  }

  if (
    message.includes("model") &&
    (message.includes("not found") ||
      message.includes("unavailable") ||
      message.includes("404"))
  ) {
    return new Error("Configured Gemini model is unavailable.");
  }

  if (
    message.includes("401") ||
    message.includes("403") ||
    message.includes("api key") ||
    message.includes("permission")
  ) {
    return new Error("Gemini authentication failed. Check server configuration.");
  }

  return new Error(error.message);
}

export class GeminiProvider implements AIProvider {
  private readonly model: string;

  private aiClient: GoogleGenAI | undefined;

  constructor(model: string) {
    this.model = model;
  }

  private getClient(): GoogleGenAI {
    if (this.aiClient) {
      return this.aiClient;
    }

    const { GEMINI_API_KEY } = getServerEnv();

    this.aiClient = new GoogleGenAI({
      apiKey: GEMINI_API_KEY,
      httpOptions: {
        timeout: REQUEST_TIMEOUT_MS,
      },
    });

    return this.aiClient;
  }

  async generatePlaylist(
    request: PlaylistGenerationRequest,
  ): Promise<NormalizedGeneratedPlaylist> {
    try {
      const response = await this.getClient().models.generateContent({
        model: this.model,
        contents: buildPlaylistGenerationPrompt(request),
      });

      const text = response.text?.trim();
      if (!text) {
        throw new Error("Gemini returned an empty response.");
      }

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(extractJsonObject(text));
      } catch {
        throw new Error("Gemini returned invalid JSON output.");
      }

      const parsedPlaylist = parseGeneratedPlaylist(parsedJson);
      if (!parsedPlaylist.success) {
        throw new Error(
          `Gemini returned invalid playlist shape. ${parsedPlaylist.errors.join("; ")}`,
        );
      }

      return normalizeGeneratedPlaylist(parsedPlaylist.data);
    } catch (error) {
      throw mapGeminiError(error);
    }
  }
}
