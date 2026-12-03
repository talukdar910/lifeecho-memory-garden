import { useSuspenseQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Sprout } from "lucide-react";
import { archiveMemoriesQuery, legacyMemoriesQuery, useMediaUrls, type ArchiveEntry } from "@/lib/archive";
import { sortMemoryTimeline } from "@/lib/memory-rules";
import { MemoryCard } from "./memory-card";
import { MEMORIAL_SAMPLE_VIDEOS } from "@/lib/sample-videos";

/** Memorials are view-only: visitors read the life history and videos but cannot add, edit or delete. */
export function MemorialTimeline({ entry }: { entry: ArchiveEntry }) {
  const { data: originals } = useSuspenseQuery(legacyMemoriesQuery(entry.person_id));
  const { data: contributions } = useSuspenseQuery(archiveMemoriesQuery(entry.id));
  const memories = sortMemoryTimeline([
    ...originals.map((memory) => ({ ...memory, contribution: false })),
    ...contributions.map((memory) => ({ ...memory, contribution: true })),
  ]);
  const { data: urls } = useMediaUrls(memories.map((m) => m.media_path));
  return (
    <section className="mt-14" aria-label="Memorial timeline">
      <div className="flex flex-col items-center gap-5 border-b border-memorial-line pb-8 text-center sm:flex-row sm:justify-between sm:text-left">
        <div>
          <Sprout aria-hidden className="mb-3 size-5 text-memorial-gold" strokeWidth={1} />
          <h2 className="text-4xl font-medium">A life, in memories</h2>
          <p className="mt-2 text-lg text-memorial-muted">{memories.length} {memories.length === 1 ? "memory" : "memories"} preserved</p>
        </div>
      </div>
      {memories.length === 0 ? (
        <div className="py-14 text-center">
          <h3 className="text-2xl">A memory worth keeping</h3>
          <p className="mt-3 text-lg text-memorial-muted">No memories are shared with you yet.</p>
        </div>
      ) : (
        <ol className="mt-10 space-y-10 border-l border-memorial-line pl-5 sm:pl-8">
          {memories.map((m, index) => {
            const year = m.memory_date?.slice(0, 4) ?? "Undated";
            const previous = memories[index - 1];
            const previousYear = previous ? previous.memory_date?.slice(0, 4) ?? "Undated" : null;
            return (
              <li key={m.id} className="relative">
                <span aria-hidden className="absolute top-2 -left-[1.55rem] size-3 rounded-full border border-memorial-gold bg-memorial sm:-left-[2.3rem]" />
                {year !== previousYear && <h3 className="mb-4 text-3xl text-memorial-gold">{year}</h3>}
                <div className="post-metadata mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-memorial-muted">
                  {m.memory_date && <time dateTime={m.memory_date}>{format(new Date(`${m.memory_date}T12:00:00`), "d MMMM yyyy")}</time>}
                  <span>{m.contribution ? "Shared remembrance" : `From ${entry.full_name}'s memories`}</span>
                </div>
                <MemoryCard memory={m} url={m.media_path ? urls?.[m.media_path] : undefined} showPrivacy={!m.contribution} reportable={!m.contribution} translationSource={m.contribution ? "archive" : "life"} />
              </li>
            );
          })}
        </ol>
      )}
      {entry.is_demo && (
        <div className="mt-12" aria-label="Video memories">
          <h3 className="text-3xl text-memorial-gold">Video memories</h3>
          <div className="mt-5 space-y-8">
            {MEMORIAL_SAMPLE_VIDEOS.map((v) => (
              <MemoryCard key={v.id} translatable={false}
                memory={{ id: v.id, kind: "video", title: v.title, body: `${v.location} · ${v.body}`, media_path: v.id, memory_date: v.date, created_at: v.date }}
                url={v.url} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}