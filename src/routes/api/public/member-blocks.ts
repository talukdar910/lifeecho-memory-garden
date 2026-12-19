import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const Ok = z.object({ ok: z.literal(true) });

export const Route = createFileRoute("/api/public/member-blocks")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listBlockedMembers",
        output: z.object({ members: z.array(z.object({ id: z.uuid(), name: z.string() })) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("member_blocks")
            .select("blocked_id, created_at")
            .order("created_at", { ascending: false })
            .limit(200);
          if (error) throw error;
          const members = await Promise.all(
            data.map(async (row) => {
              const { data: member } = await supabase.rpc("public_member", { _id: row.blocked_id });
              return { id: row.blocked_id, name: member?.[0]?.full_name ?? "Member" };
            }),
          );
          return { members };
        },
      }),
      apiPost({
        name: "blockMember",
        input: z.object({ memberId: z.uuid() }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          if (input.memberId === userId) throw apiError(400, "You cannot block yourself");
          const { error } = await supabase
            .from("member_blocks")
            .upsert({ blocker_id: userId, blocked_id: input.memberId }, { onConflict: "blocker_id,blocked_id", ignoreDuplicates: true });
          if (error) throw error;
          return { ok: true as const };
        },
      }),
      apiDelete({
        name: "unblockMember",
        input: z.object({ memberId: z.uuid() }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("member_blocks").delete().eq("blocker_id", userId).eq("blocked_id", input.memberId);
          if (error) throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
