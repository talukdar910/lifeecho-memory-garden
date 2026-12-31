import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/api/public/app-links")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAppLinks",
        public: true,
        output: z.object({ websiteUrl: z.string(), privacyUrl: z.string(), resetPasswordUrl: z.string() }),
        handler: async () => {
          const site = (process.env["LOVABLE_SITE_URL"] || SITE_URL).replace(/\/$/, "");
          return { websiteUrl: site, privacyUrl: `${site}/privacy`, resetPasswordUrl: `${site}/reset-password` };
        },
      }),
    ),
  },
});
