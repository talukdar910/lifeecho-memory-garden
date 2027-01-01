import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseInfiniteQuery, useQuery } from "@tanstack/react-query";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Clock, MapPin, Pause, Play } from "lucide-react";
import { useMediaUrls, ensureCompleteProfile, archiveListQuery } from "@/lib/archive";
import { communityFeedQuery } from "@/lib/community";
import { profileSlug } from "@/lib/memory-rules";
import { LIVING_SAMPLE_VIDEOS } from "@/lib/sample-videos";

export const Route = createFileRoute("/_authenticated/videos")({
  head: () => ({ meta: [
    { title: "Living Videos — Atternis Life" },
    { name: "description", content: "A vertical feed of video moments from living members." },
    { property: "og:title", content: "Living Videos — Atternis Life" },
    { property: "og:description", content: "A vertical feed of video moments from living members." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  loader: async ({ context }) => {
    await Promise.all([ensureCompleteProfile(context.queryClient), context.queryClient.ensureInfiniteQueryData(communityFeedQuery())]);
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
          <article key={v.id} className="flex h-dvh w-screen snap-start snap-always flex-col px-2 pt-[calc(4.25rem+env(safe-area-inset-top))] pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-2">
            <VideoSlide src={v.url}>
              <p className="space-y-1 font-display text-base text-memorial-foreground">
                <span className="flex items-center gap-2"><Clock className="size-4 shrink-0 text-memorial-gold" />{new Date(v.date).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })} • {new Date(v.date).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span>
                {v.location && <span className="flex items-center gap-2"><MapPin className="size-4 shrink-0 text-memorial-gold" />{v.location}</span>}
              </p>
              <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
                <div className="min-w-0">
                  <h2 className="line-clamp-2 text-2xl leading-tight tracking-wide text-memorial-foreground uppercase">{v.title}</h2>
                  <p className="mt-1 text-base text-memorial-foreground/85">
                    {m ? <>Honoring {m.full_name}{m.date_of_birth && m.date_of_death ? ` (${m.date_of_birth.slice(0, 4)}–${m.date_of_death.slice(0, 4)})` : ""}</> : v.name}
                    {v.fictional && <span className="post-metadata ml-3 text-post-category">Fictional story</span>}
                  </p>
                </div>
                {m && (
                  <Link to="/archive/$number" params={{ number: profileSlug(m.profile_number) }} aria-label={`Open memorial of ${m.full_name}`}
                    className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-memorial-gold shadow-[0_0_12px_var(--color-memorial-gold)]">
                    {avatar ? <img src={avatar} alt="" className="size-full object-cover" /> : <span className="text-xl text-memorial-gold">{m.full_name[0]}</span>}
                  </Link>
                )}
              </div>
            </VideoSlide>
          </article>
        );
      })}
    </div>
  );
}

const SLIDE_GAP = 12;

/** The largest box of the video's own shape that fits the room left above its details, so nothing is cut off. */
function fitWithin(width: number, height: number, ratio: number | null) {
  const h = Math.max(height, 0);
  if (!ratio || width <= 0 || h <= 0) return { width: Math.max(width, 0), height: h };
  const w = Math.min(width, h * ratio);
  return { width: Math.round(w), height: Math.round(w / ratio) };
}

/** One video with its details directly below; the player takes the video's own shape, as large as the screen allows. */
function VideoSlide({ src, children }: { src: string | undefined; children: ReactNode }) {
  const area = useRef<HTMLDivElement>(null);
  const details = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<{ width: number; height: number } | null>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  useEffect(() => {
    const a = area.current, d = details.current;
    if (!a || !d) return;
    const measure = () => setRoom({ width: a.clientWidth, height: a.clientHeight - d.offsetHeight - SLIDE_GAP });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(a);
    observer.observe(d);
    return () => observer.disconnect();
  }, []);
  const size = room ? fitWithin(room.width, room.height, ratio) : null;
  return (
    <div ref={area} className="flex min-h-0 flex-1 flex-col items-center justify-center" style={{ gap: SLIDE_GAP }}>
      <div data-testid="video-frame" className={`floating-media relative shrink-0 overflow-hidden rounded-lg bg-memorial ${size ? "" : "min-h-0 w-full flex-1"}`} style={size ?? undefined}>
        {src ? <FeedVideo src={src} onRatio={setRatio} />
          : <div className="absolute inset-0 animate-pulse bg-muted" />}
      </div>
      <div ref={details} data-testid="video-details" className="w-full shrink-0 px-3 pb-1">
        {children}
      </div>
    </div>
  );
}

function FeedVideo({ src, onRatio }: { src: string; onRatio: (ratio: number) => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => { const el = ref.current; if (!el) return; if (el.paused) void el.play(); else el.pause(); };
  return (
    <>
      <video ref={ref} src={src} playsInline loop preload="metadata" onClick={toggle} onLoadedMetadata={(e) => { const el = e.currentTarget; if (el.videoWidth > 0 && el.videoHeight > 0) onRatio(el.videoWidth / el.videoHeight); }} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} className="absolute inset-0 size-full object-contain" />
      <button type="button" onClick={toggle} aria-label={playing ? "Pause video" : "Play video"} className="absolute bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-full p-2 text-memorial-gold">
        {playing ? <Pause className="size-6" /> : <Play className="size-6" />}
      </button>
    </>
  );
}
