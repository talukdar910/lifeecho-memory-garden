import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { Clock, MapPin } from "lucide-react";
import { useMediaUrls, ensureCompleteProfile } from "@/lib/archive";
import { communityFeedQuery } from "@/lib/community";
import { LIVING_SAMPLE_VIDEOS } from "@/lib/sample-videos";

export const Route = createFileRoute("/_authenticated/videos")({
  head: () => ({ meta: [{ title: "Living Videos — LifeEcho" }, { name: "description", content: "A vertical feed of video moments from living members." }] }),
  loader: async ({ context }) => {
    await ensureCompleteProfile(context.queryClient);
    await context.queryClient.ensureInfiniteQueryData(communityFeedQuery());
  },
  component: VideosPage,
});

interface VideoItem { id: string; name: string; title: string; url?: string | undefined; date: string; location: string | null; fictional: boolean }

function VideosPage() {
  const feed = useSuspenseInfiniteQuery(communityFeedQuery());
  const memberVideos = feed.data.pages.flat().filter((p) => p.kind === "video" && p.media_path);
  const { data: urls } = useMediaUrls(memberVideos.map((p) => p.media_path));
  const items: VideoItem[] = [
    ...memberVideos.map((p) => ({ id: p.id, name: p.author_name, title: p.title, url: p.media_path ? urls?.[p.media_path] : undefined, date: p.created_at, location: p.author_country, fictional: false })),
    ...LIVING_SAMPLE_VIDEOS.map((v) => ({ ...v, fictional: true })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="timeline-serif mx-auto max-w-xl px-4 py-8">
      <p className="eyebrow">The living community</p>
      <h1 className="mt-2 text-4xl md:text-5xl">Living Videos</h1>
      <div className="mt-8 space-y-10">
        {items.map((v) => (
          <article key={v.id} className="glass-panel overflow-hidden rounded-3xl border border-memorial-gold/30 p-3 shadow-[0_0_30px_-12px_var(--color-memorial-gold)]">
            <div className="overflow-hidden rounded-2xl border border-memorial-gold/40 bg-black">
              {v.url ? <video src={v.url} controls playsInline preload="metadata" className="aspect-[9/12] w-full object-cover" />
                : <div className="aspect-[9/12] w-full animate-pulse bg-muted" />}
            </div>
            <div className="px-2 pt-4 pb-2">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <p className="truncate text-xl font-semibold">{v.name}</p>
                {v.fictional && <span className="post-metadata shrink-0 text-post-category">Fictional story</span>}
              </div>
              <h2 className="mt-1 text-2xl">{v.title}</h2>
              <p className="post-metadata mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
                <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{new Date(v.date).toLocaleString(undefined, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                {v.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{v.location}</span>}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
