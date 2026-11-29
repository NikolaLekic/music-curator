import { NextResponse } from "next/server";

import { parseYouTubeSearchRequest } from "@/lib/schemas/youtube.schema";
import { YouTubeService } from "@/services/youtube/YouTubeService";
import type { YouTubeSearchResponse } from "@/types";

interface ErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: string[];
  };
}

interface SuccessBody {
  success: true;
  data: YouTubeSearchResponse;
}

function errorResponse(
  status: number,
  code: string,
  message: string,
  details?: string[],
) {
  const body: ErrorBody = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };

  return NextResponse.json(body, { status });
}

function mapServiceError(error: unknown): {
  status: number;
  code: string;
  message: string;
} {
  if (!(error instanceof Error)) {
    return {
      status: 502,
      code: "youtube_search_failed",
      message: "Failed to search YouTube for this request.",
    };
  }

  const message = error.message.toLowerCase();

  if (message.includes("quota")) {
    return {
      status: 429,
      code: "youtube_quota_limited",
      message: "YouTube quota is currently limited. Please try again later.",
    };
  }

  if (message.includes("rate limit")) {
    return {
      status: 429,
      code: "youtube_rate_limited",
      message: "YouTube rate limit reached. Please try again later.",
    };
  }

  if (message.includes("authentication")) {
    return {
      status: 500,
      code: "youtube_configuration_error",
      message: "YouTube server configuration is invalid.",
    };
  }

  if (message.includes("invalid server environment configuration")) {
    return {
      status: 500,
      code: "youtube_configuration_error",
      message: "YouTube server configuration is invalid.",
    };
  }

  return {
    status: 502,
    code: "youtube_search_failed",
    message: "Failed to search YouTube for this request.",
  };
}

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return errorResponse(
      400,
      "invalid_json",
      "Request body must be valid JSON.",
    );
  }

  const parsed = parseYouTubeSearchRequest(payload);
  if (!parsed.success) {
    return errorResponse(
      400,
      "invalid_request",
      "Invalid YouTube search request payload.",
      parsed.errors,
    );
  }

  try {
    const service = new YouTubeService();
    const candidates = await service.searchTrack(parsed.data);

    const body: SuccessBody = {
      success: true,
      data: {
        candidates,
      },
    };

    return NextResponse.json(body, { status: 200 });
  } catch (error) {
    const mapped = mapServiceError(error);
    return errorResponse(mapped.status, mapped.code, mapped.message);
  }
}
