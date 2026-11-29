import type { YouTubeVideoCandidate } from "@/types";

const PREFERRED_TERMS = ["official", "audio", "topic", "lyrics"];
const PENALIZED_TERMS = ["live", "cover", "karaoke", "remix", "nightcore"];
const MIN_ACCEPTED_SCORE = 45;

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function includesWholePhrase(haystack: string, needle: string): boolean {
  if (!needle) {
    return false;
  }

  return haystack.includes(needle);
}

function scoreCandidate(
  candidate: YouTubeVideoCandidate,
  artist: string,
  title: string,
): number {
  const normalizedArtist = normalize(artist);
  const normalizedTitle = normalize(title);
  const candidateTitle = normalize(candidate.title);
  const candidateChannel = normalize(candidate.channelTitle);
  const fullText = `${candidateTitle} ${candidateChannel}`;

  let score = 0;

  if (includesWholePhrase(candidateTitle, normalizedTitle)) {
    score += 40;
  }

  if (includesWholePhrase(fullText, normalizedArtist)) {
    score += 30;
  }

  for (const term of PREFERRED_TERMS) {
    if (fullText.includes(term)) {
      score += 5;
    }
  }

  for (const term of PENALIZED_TERMS) {
    if (fullText.includes(term)) {
      score -= 15;
    }
  }

  return score;
}

export function selectBestVideoCandidate(
  candidates: YouTubeVideoCandidate[],
  artist: string,
  title: string,
): YouTubeVideoCandidate | undefined {
  let bestCandidate: YouTubeVideoCandidate | undefined;
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const candidate of candidates) {
    const score = scoreCandidate(candidate, artist, title);
    if (score > bestScore) {
      bestScore = score;
      bestCandidate = candidate;
    }
  }

  if (!bestCandidate || bestScore < MIN_ACCEPTED_SCORE) {
    return undefined;
  }

  return bestCandidate;
}
