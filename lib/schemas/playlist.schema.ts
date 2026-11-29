import { z } from "zod";

import { trackSchema } from "./track.schema";

export const playlistSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  originalPrompt: z.string().trim().min(1),
  tracks: z.array(trackSchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
