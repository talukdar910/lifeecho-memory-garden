import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { LegacyContact } from "@/lib/api-schemas/memory";
import { normalizeContactEmail, validateLegacyContact } from "@/lib/memory-rules";

export const Route = createFileRoute("/api/public/legacy-contacts")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listLegacyContacts",
        output: z.object({ contacts: z.array(LegacyContact) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("legacy_contacts")
            .select("id, contact_name, contact_email")
            .eq("owner_id", userId)
            .order("created_at", { ascending: true })
            .limit(200);
          if (error) throw error;
          return { contacts: data.map((row) => ({ id: row.id, name: row.contact_name, email: row.contact_email })) };
        },
      }),
      apiPost({
        name: "addLegacyContact",
        input: z.object({ email: z.string().trim().max(254), name: z.string().trim().max(120).optional() }),
        output: LegacyContact,
        handler: async ({ input, supabase, userId, getUser }) => {
          const user = await getUser();
          const { data: existing, error: readError } = await supabase.from("legacy_contacts").select("contact_email").eq("owner_id", userId);
          if (readError) throw readError;
          const problem = validateLegacyContact(input.email, user?.email ?? "", existing.map((row) => row.contact_email));
          if (problem) throw apiError(400, problem);
          const { data, error } = await supabase
            .from("legacy_contacts")
            .insert({ owner_id: userId, contact_email: normalizeContactEmail(input.email), contact_name: input.name || null })
            .select("id, contact_name, contact_email")
            .single();
          if (error) throw error;
          return { id: data.id, name: data.contact_name, email: data.contact_email };
        },
      }),
      apiDelete({
        name: "removeLegacyContact",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("legacy_contacts").delete().eq("id", input.id).eq("owner_id", userId);
          if (error) throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
