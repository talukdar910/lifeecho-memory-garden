import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { pushNewMessage } from "@/lib/message-push.server";

/** After a member sends a message on the website: notifies the phones of the others in the chat. */
export const notifyNewMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ messageId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await pushNewMessage(data.messageId, context.userId);
    return { ok: true as const };
  });
