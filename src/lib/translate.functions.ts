import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { languageName } from "@/lib/locales";
import { isTranslationFresh } from "@/lib/memory-rules";
import { translationInput } from "@/lib/translation-input";

/** Translates a memory the signed-in reader is allowed to see; results are saved and reused. */
export const translateMemory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(translationInput)
  .handler(async ({ data, context }) => {
    // RLS decides whether this reader may see the memory at all.
    let memory: { id: string; title: string; body: string | null; updated_at: string } | null;
    if (data.source === "fictional") {
      const { FICTIONAL_LIVES } = await import("@/lib/fictional-lives");
      const life = FICTIONAL_LIVES.find((life) => life.id === data.memoryId);
      memory = life ? { id: life.id, title: life.title, body: life.body, updated_at: "" } : null;
    } else {
      const result = await context.supabase
        .from(data.source === "archive" ? "archive_memories" : "life_memories")
        .select("id, title, body, updated_at")
        .eq("id", data.memoryId)
        .maybeSingle();
      if (result.error) throw new Error("Could not load this memory.");
      memory = result.data;
    }
    if (!memory) throw new Error("Memory not found.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const revisionBytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([memory.title, memory.body, memory.updated_at])));
    const revision = Array.from(new Uint8Array(revisionBytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
    if (data.source !== "life") {
      const { data: cached, error } = await supabaseAdmin.from("content_translations")
        .select("title, body, source_revision")
        .eq("memory_source", data.source).eq("memory_id", memory.id).eq("language", data.language).maybeSingle();
      if (error) throw new Error("Could not load the saved translation.");
      if (cached?.source_revision === revision) return { title: cached.title, body: cached.body, language: data.language, cached: true };
    } else {
      const { data: cached, error } = await supabaseAdmin
      .from("memory_translations")
      .select("title, body, source_updated_at")
      .eq("memory_id", memory.id)
      .eq("language", data.language)
      .maybeSingle();
      if (error) throw new Error("Could not load the saved translation.");
      if (cached && isTranslationFresh(memory.updated_at, cached.source_updated_at)) {
        return { title: cached.title, body: cached.body, language: data.language, cached: true };
      }
    }

    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("AI translation isn't set up yet.");
    const { translateMemoryText } = await import("@/lib/ai/translate.server");
    const out = await translateMemoryText(apiKey, {
      title: memory.title,
      body: memory.body,
      languageName: languageName(data.language),
    });
    const saved = data.source === "life" ? await supabaseAdmin.from("memory_translations").upsert({
      memory_id: memory.id,
      language: data.language,
      title: out.title,
      body: out.body,
      source_updated_at: memory.updated_at,
    }) : await supabaseAdmin.from("content_translations").upsert({
      memory_source: data.source, memory_id: memory.id, language: data.language,
      title: out.title, body: out.body, source_revision: revision,
    });
    if (saved.error) throw new Error("The translation could not be saved. Please try again later.");
    return { ...out, language: data.language, cached: false };
  });
