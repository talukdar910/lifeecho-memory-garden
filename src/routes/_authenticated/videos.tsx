import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Clock, MapPin } from "lucide-react";
import { useMediaUrls, ensureCompleteProfile, archiveListQuery } from "@/lib/archive";
import { communityFeedQuery } from "@/lib/community";
import { profileSlug } from "@/lib/memory-rules";
import { LIVING_SAMPLE_VIDEOS } from "@/lib/sample-videos";

export const Route = createFileRoute("/_authenticated/videos")({
  head: () => ({ meta: [{ title: "Living Videos — LifeEcho" }, { name: "description", content: "A vertical feed of video moments from living members." }] }),
  loader: async ({ context }) => {
    await ensureCompleteProfile(context.queryClient);
    await context.queryClient.ensureInfiniteQueryData(communityFeedQuery());
  },
  component: VideosPage,
});

interface VideoItem { id: string; name: string; title: string; url?: string | undefined; date: string; location: string | null; fictional: boolean; memorialNumber?: number | undefined }

function VideosPage() {
  const feed = useSuspenseInfiniteQuery(communityFeedQuery());
  const archive = useQuery(archiveListQuery());
  const memberVideos = feed.data.pages.flat().filter((p) => p.kind === "video" && p.media_path);
  const { data: urls } = useMediaUrls(memberVideos.map((p) => p.media_path));
  const memorials = new Map((archive.data ?? []).map((e) => [e.profile_number, e]));
  const { data: avatars } = useMediaUrls((archive.data ?? []).map((e) => e.avatar_path));
  const items: VideoItem[] = [
    ...memberVideos.map((p) => ({ id: p.id, name: p.author_name, title: p.title, url: p.media_path ? urls?.[p.media_path] : undefined, date: p.created_at, location: p.author_country, fictional: false })),
    ...LIVING_SAMPLE_VIDEOS.map((v) => ({ ...v, fictional: true })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="timeline-serif h-[calc(100dvh-4rem)] snap-y snap-mandatory overflow-y-auto bg-memorial">
      <h1 className="sr-only">Living Videos</h1>
      {items.map((v) => {
        const m = v.memorialNumber ? memorials.get(v.memorialNumber) : undefined;
        const avatar = m?.avatar_path ? avatars?.[m.avatar_path] : undefined;
        return (
          <article key={v.id} className="relative h-full w-full snap-start snap-always p-2">
            <div className="relative h-full overflow-hidden rounded-2xl border border-memorial-gold/50 bg-memorial shadow-[0_0_24px_-6px_var(--color-memorial-gold)]">
              {v.url ? <video src={v.url} controls playsInline loop preload="metadata" className="absolute inset-0 size-full object-cover" />
                : <div className="absolute inset-0 animate-pulse bg-muted" />}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-memorial via-memorial/75 to-transparent px-5 pt-24 pb-16">
                {m && (
                  <Link to="/archive/$number" params={{ number: profileSlug(m.profile_number) }} aria-label={`Open memorial of ${m.full_name}`}
                    className="pointer-events-auto mb-4 inline-flex max-w-full items-center gap-3 rounded-full border border-memorial-gold/40 bg-memorial/70 py-1 pr-4 pl-1 backdrop-blur-sm">
                    <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-memorial-gold shadow-[0_0_10px_var(--color-memorial-gold)] grayscale">
                      {avatar ? <img src={avatar} alt="" className="size-full object-cover" /> : <span className="text-memorial-gold">{m.full_name[0]}</span>}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs text-memorial-gold italic">In loving memory</span>
                      <span className="memorial-plaque-name block truncate text-lg">{m.full_name}</span>
                    </span>
                  </Link>
                )}
                <p className="truncate text-lg text-memorial-foreground">{v.name}{v.fictional && <span className="post-metadata ml-3 text-post-category">Fictional story</span>}</p>
                <h2 className="mt-1 text-2xl text-memorial-foreground">{v.title}</h2>
                <p className="post-metadata mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-memorial-gold">
                  <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{new Date(v.date).toLocaleString(undefined, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                  {v.location && <span className="inline-flex items-center gap-1 rounded-full border border-memorial-gold/40 px-2 py-0.5"><MapPin className="size-3.5" />{v.location}</span>}
                </p>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
