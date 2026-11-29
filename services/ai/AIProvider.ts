import type {
  NormalizedGeneratedPlaylist,
  PlaylistGenerationRequest,
} from "@/types";

export interface AIProvider {
  generatePlaylist(
    request: PlaylistGenerationRequest,
  ): Promise<NormalizedGeneratedPlaylist>;
}
