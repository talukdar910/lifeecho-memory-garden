import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers, apiPost } from "@/lib/api-route";

const Ok = z.object({ ok: z.literal(true) });
const Token = z.string().min(20).max(4096);

export const Route = createFileRoute("/api/public/push-devices")({
  server: {
    handlers: apiHandlers(
      // The signed-in member's phone starts receiving notifications; a phone belongs to whoever last signed in on it.
      apiPost({
        name: "registerPushDevice",
        input: z.object({ token: Token, platform: z.enum(["android"]) }),
        output: Ok,
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("register_push_device", { _token: input.token, _platform: input.platform });
          if (error) throw error;
          return { ok: true as const };
        },
      }),
      apiDelete({
        name: "removePushDevice",
        input: z.object({ token: Token }),
        output: Ok,
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("remove_push_device", { _token: input.token });
          if (error) throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
