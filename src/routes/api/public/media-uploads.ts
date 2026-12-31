import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

const FOLDER = { memory: "memories", avatar: "avatar" } as const;

export const Route = createFileRoute("/api/public/media-uploads")({
  server: {
    handlers: apiHandlers(
      apiPost({
        // A one-time place in the caller's own folder; the phone sends the file there itself.
        name: "createMediaUpload",
        input: z.object({ purpose: z.enum(["memory", "avatar"]), extension: z.string().regex(/^[a-z0-9]{1,8}$/) }),
        output: z.object({ path: z.string(), token: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          const path = `${userId}/${FOLDER[input.purpose]}/${crypto.randomUUID()}.${input.extension}`;
          const { data, error } = await supabase.storage.from("memories").createSignedUploadUrl(path);
          if (error) throw error;
          return { path: data.path, token: data.token };
        },
      }),
    ),
  },
});
