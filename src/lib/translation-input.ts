import { isSupportedLanguage } from "@/lib/memory-rules";
import { FICTIONAL_LIVES } from "@/lib/fictional-lives";

export type TranslationSource = "life" | "archive" | "fictional";

export function translationInput(input: { memoryId: string; language: string; source?: TranslationSource }) {
  const source = input?.source ?? "life";
  if (!["life", "archive", "fictional"].includes(source)) throw new Error("Invalid memory source");
  const validId = source === "fictional"
    ? FICTIONAL_LIVES.some((life) => life.id === input?.memoryId)
    : typeof input?.memoryId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.memoryId);
  if (!validId) throw new Error("Invalid memory");
  if (!isSupportedLanguage(input.language)) throw new Error("Unsupported language");
  return { memoryId: input.memoryId, language: input.language, source };
}