import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Clock, MapPin, Pause, Play } from "lucide-react";
import { useMediaUrls, ensureCompleteProfile, archiveListQuery } from "@/lib/archive";
import { communityFeedQuery } from "@/lib/community";
import { profileSlug } from "@/lib/memory-rules";
import { LIVING_SAMPLE_VIDEOS } from "@/lib/sample-videos";

export const Route = createFileRoute("/_authenticated/videos")({
  head: () => ({ meta: [
    { title: "Living Videos — LifeEcho" },
    { name: "description", content: "A vertical feed of video moments from living members." },
    { property: "og:title", content: "Living Videos — LifeEcho" },
    { property: "og:description", content: "A vertical feed of video moments from living members." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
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
    <div className="timeline-serif fixed inset-0 z-30 h-dvh w-screen snap-y snap-mandatory overflow-x-hidden overflow-y-auto overscroll-contain scroll-smooth bg-memorial">
      <h1 className="sr-only">Living Videos</h1>
      {items.map((v) => {
        const m = v.memorialNumber ? memorials.get(v.memorialNumber) : undefined;
        const avatar = m?.avatar_path ? avatars?.[m.avatar_path] : undefined;
        return (
          <article key={v.id} className="relative h-dvh w-screen snap-start snap-always px-2 pt-[calc(4.25rem+env(safe-area-inset-top))] pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-2">
            <div className="relative h-full overflow-hidden rounded-2xl border border-memorial-gold/50 bg-memorial shadow-[0_0_28px_-4px_var(--color-memorial-gold)]">
              {v.url ? <FeedVideo src={v.url} />
                : <div className="absolute inset-0 animate-pulse bg-muted" />}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-memorial via-memorial/85 to-transparent z-20 px-5 pt-32 pb-16 [text-shadow:0_1px_3px_var(--color-memorial)]">
                <p className="space-y-2 font-display text-lg text-memorial-foreground">
                  <span className="flex items-center gap-2"><Clock className="size-4 shrink-0 text-memorial-gold" />{new Date(v.date).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })} • {new Date(v.date).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span>
                  {v.location && <span className="flex items-center gap-2"><MapPin className="size-4 shrink-0 text-memorial-gold" />{v.location}</span>}
                </p>
                <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
                  <div className="min-w-0">
                    <h2 className="text-3xl leading-tight tracking-wide text-memorial-foreground uppercase">{v.title}</h2>
                    <p className="mt-1 text-lg text-memorial-foreground/85">
                      {m ? <>Honoring {m.full_name}{m.date_of_birth && m.date_of_death ? ` (${m.date_of_birth.slice(0, 4)}–${m.date_of_death.slice(0, 4)})` : ""}</> : v.name}
                      {v.fictional && <span className="post-metadata ml-3 text-post-category">Fictional story</span>}
                    </p>
                  </div>
                  {m && (
                    <Link to="/archive/$number" params={{ number: profileSlug(m.profile_number) }} aria-label={`Open memorial of ${m.full_name}`}
                      className="pointer-events-auto flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-memorial-gold shadow-[0_0_18px_var(--color-memorial-gold)]">
                      {avatar ? <img src={avatar} alt="" className="size-full object-cover" /> : <span className="text-2xl text-memorial-gold">{m.full_name[0]}</span>}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function FeedVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => { const el = ref.current; if (!el) return; if (el.paused) void el.play(); else el.pause(); };
  return (
    <>
      <video ref={ref} src={src} playsInline loop preload="metadata" onClick={toggle} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} className="absolute inset-0 size-full object-cover" />
      <button type="button" onClick={toggle} aria-label={playing ? "Pause video" : "Play video"} className="absolute bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-full p-2 text-memorial-gold">
        {playing ? <Pause className="size-6" /> : <Play className="size-6" />}
      </button>
    </>
  );
}
