import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteMyAccount",
        output: z.object({ deleted: z.literal(true), keptLegacyMemories: z.number() }),
        handler: async ({ userId }) => {
          // userId comes from the caller's verified token; the privileged step is scoped to that user only.
          const { deleteMemberAccount } = await import("@/lib/account-deletion.server");
          const { keptLegacyMemories } = await deleteMemberAccount(userId);
          return { deleted: true as const, keptLegacyMemories };
        },
      }),
    ),
  },
});
