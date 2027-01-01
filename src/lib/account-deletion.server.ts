import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { survivesAccountDeletion } from "@/lib/memory-rules";

const BUCKET = "memories";
const BATCH = 200;

function storedPaths(paths: (string | null)[]): string[] {
  return paths.filter((p): p is string => !!p && !/^https?:\/\//.test(p) && !p.startsWith("/"));
}

async function removeFiles(paths: (string | null)[]) {
  const stored = storedPaths(paths);
  if (stored.length) await supabaseAdmin.storage.from(BUCKET).remove(stored);
}

/**
 * Removes a member's account. Sign-in always ends. Memories marked Legacy stay, with the profile they belong to,
 * for the member's designated contacts; when there are none, the profile and sign-in record are removed entirely.
 * Call only with a user ID verified from the caller's own token.
 */
export async function deleteMemberAccount(userId: string): Promise<{ keptLegacyMemories: number }> {
  // Memories that do not survive, with their files, in batches.
  for (;;) {
    const { data, error } = await supabaseAdmin
      .from("life_memories")
      .select("id, media_path, privacy")
      .eq("owner_id", userId)
      .neq("privacy", "legacy")
      .limit(BATCH);
    if (error) throw error;
    const doomed = data.filter((row) => !survivesAccountDeletion(row.privacy));
    if (!doomed.length) break;
    await removeFiles(doomed.map((row) => row.media_path));
    const { error: removeError } = await supabaseAdmin.from("life_memories").delete().in("id", doomed.map((row) => row.id));
    if (removeError) throw removeError;
  }

  // Contributions to memorials, likes, comments and blocks.
  for (;;) {
    const { data, error } = await supabaseAdmin.from("archive_memories").select("id, media_path").eq("owner_id", userId).limit(BATCH);
    if (error) throw error;
    if (!data.length) break;
    await removeFiles(data.map((row) => row.media_path));
    const { error: removeError } = await supabaseAdmin.from("archive_memories").delete().in("id", data.map((row) => row.id));
    if (removeError) throw removeError;
  }
  for (const step of [
    supabaseAdmin.from("memory_likes").delete().eq("user_id", userId),
    supabaseAdmin.from("memory_comments").delete().eq("author_id", userId),
    supabaseAdmin.from("member_blocks").delete().eq("blocker_id", userId),
    supabaseAdmin.from("member_blocks").delete().eq("blocked_id", userId),
    supabaseAdmin.from("push_devices").delete().eq("user_id", userId),
  ]) {
    const { error } = await step;
    if (error) throw error;
  }

  // Messages: the member's own messages and reports go; chats left with nobody in them go too.
  const { data: chats, error: chatsError } = await supabaseAdmin.from("conversation_members").select("conversation_id").eq("user_id", userId);
  if (chatsError) throw chatsError;
  // Photos and voice messages the member sent, in batches, before their messages go.
  for (;;) {
    const { data: sent, error } = await supabaseAdmin
      .from("messages")
      .select("id, attachment_path")
      .eq("sender_id", userId)
      .not("attachment_path", "is", null)
      .limit(BATCH);
    if (error) throw error;
    if (!sent.length) break;
    await removeFiles(sent.map((row) => row.attachment_path));
    const { error: gone } = await supabaseAdmin.from("messages").delete().in("id", sent.map((row) => row.id));
    if (gone) throw gone;
  }
  for (const step of [
    supabaseAdmin.from("message_reports").delete().eq("reporter_id", userId),
    supabaseAdmin.from("messages").delete().eq("sender_id", userId),
    supabaseAdmin.from("conversation_members").delete().eq("user_id", userId),
  ]) {
    const { error } = await step;
    if (error) throw error;
  }
  for (let i = 0; i < chats.length; i += BATCH) {
    const ids = chats.slice(i, i + BATCH).map((row) => row.conversation_id);
    const { data: remaining, error } = await supabaseAdmin.from("conversation_members").select("conversation_id").in("conversation_id", ids);
    if (error) throw error;
    const kept = new Set(remaining.map((row) => row.conversation_id));
    const empty = ids.filter((id) => !kept.has(id));
    if (empty.length) {
      const { error: removeError } = await supabaseAdmin.from("conversations").delete().in("id", empty);
      if (removeError) throw removeError;
    }
  }

  const { count, error: countError } = await supabaseAdmin
    .from("life_memories")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", userId)
    .eq("privacy", "legacy");
  if (countError) throw countError;
  const kept = count ?? 0;

  if (kept === 0) {
    const { data: profile } = await supabaseAdmin.from("profiles").select("avatar_url").eq("id", userId).maybeSingle();
    await removeFiles([profile?.avatar_url ?? null]);
    const { error: contactsError } = await supabaseAdmin.from("legacy_contacts").delete().eq("owner_id", userId);
    if (contactsError) throw contactsError;
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) throw error;
    return { keptLegacyMemories: 0 };
  }

  // Legacy memories stay with their profile: end sign-in for good without removing the record they hang on.
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const password = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password, ban_duration: "876000h" });
  if (error) throw error;
  return { keptLegacyMemories: kept };
}
