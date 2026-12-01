import { useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { Heart, Landmark, MessageCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddMemoryDialog } from "@/components/lifeecho/add-memory-dialog";
import { ArchiveSpotlight } from "@/components/lifeecho/archive-spotlight";
import { archiveListQuery, ensureCompleteProfile, useMediaUrls, type ArchiveEntry } from "@/lib/archive";
import { communityFeedQuery, livingMembersQuery, weaveTimeline, type FeedPost, type LivingMember } from "@/lib/community";
import { formatProfileNumber, lifespan, profileSlug } from "@/lib/memory-rules";
import marble from "@/assets/memorial-marble.asset.json";

export const Route = createFileRoute("/_authenticated/community")({
  head: () => ({
    meta: [
      { title: "Community — LifeEcho" },
      { name: "description", content: "Scroll through living members' shared moments and memorial art from the LifeEcho Archive." },
      { property: "og:title", content: "Community — LifeEcho" },
      { property: "og:description", content: "Living stories and memorials, woven into one timeline." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await ensureCompleteProfile(context.queryClient);
    await Promise.all([
      context.queryClient.ensureInfiniteQueryData(communityFeedQuery()),
      context.queryClient.ensureQueryData(archiveListQuery()),
    ]);
  },
  component: CommunityPage,
});

function initials(name: string) {
  return name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
}

function CommunityPage() {
  const feed = useSuspenseInfiniteQuery(communityFeedQuery());
  const archive = useQuery(archiveListQuery());
  const members = useQuery(livingMembersQuery());
  const posts = feed.data.pages.flat();
  const memorials = archive.data ?? [];
  const items = weaveTimeline(posts, memorials);
  const media = useMediaUrls([
    ...posts.flatMap((p) => [p.media_path, p.author_avatar]),
    ...memorials.map((m) => m.avatar_path),
    ...(members.data ?? []).map((m) => m.avatar_path),
  ]);
  const urls = media.data ?? {};

  const sentinel = useRef<HTMLDivElement>(null);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = feed;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting && !isFetchingNextPage) void fetchNextPage();
    }, { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="timeline-serif">
      <ArchiveSpotlight />
      <div className="mx-auto max-w-2xl px-4 py-8">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div className="min-w-0">
            <p className="eyebrow">The living community</p>
            <h1 className="mt-2 text-4xl md:text-5xl">Shared lives</h1>
          </div>
          <div className="flex flex-col items-center gap-1">
            <AddMemoryDialog />
            <Button asChild variant="ghost" className="font-sans text-sm font-normal text-muted-foreground">
              <Link to="/dashboard">My memories</Link>
            </Button>
          </div>
        </div>

        <LivingStrip members={members.data ?? []} urls={urls} />

        <div className="mt-8 space-y-6">
          {items.map((item) =>
            item.type === "post" ? (
              <PostCard key={item.key} post={item.post} urls={urls} />
            ) : (
              <MemorialArt key={item.key} entry={item.entry} url={item.entry.avatar_path ? urls[item.entry.avatar_path] : undefined} />
            ),
          )}
          {!items.length && <p className="py-12 text-center text-muted-foreground">Be the first to share a public memory.</p>}
          <div ref={sentinel} className="py-6 text-center text-sm text-muted-foreground">
            {isFetchingNextPage ? "Loading more moments…" : hasNextPage ? "" : items.length ? "You've reached the beginning of our shared story." : ""}
          </div>
        </div>
      </div>
    </div>
  );
}

function LivingStrip({ members, urls }: { members: LivingMember[]; urls: Record<string, string> }) {
  if (!members.length) return null;
  return (
    <section className="mt-8">
      <h2 className="flex items-center gap-2 text-2xl"><Sparkles className="size-5 text-primary" /> Living members</h2>
      <div className="-mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
        {members.map((m) => (
          <Link key={m.id} to="/echo/$memberId" params={{ memberId: m.id }}
            className="glass-panel w-28 shrink-0 snap-start rounded-2xl p-3 text-center transition hover:-translate-y-0.5">
            <div className="mx-auto size-16 overflow-hidden rounded-full bg-muted ring-2 ring-primary/60 ring-offset-2 ring-offset-background">
              {m.avatar_path && urls[m.avatar_path] ? (
                <img src={urls[m.avatar_path]} alt={m.full_name} loading="lazy" className="size-full object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center text-lg font-semibold">{initials(m.full_name)}</span>
              )}
            </div>
            <p className="serif mt-2 truncate text-base">{m.full_name}</p>
            <p className="truncate text-xs text-muted-foreground">{m.public_count} {m.public_count === 1 ? "moment" : "moments"}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

function PostCard({ post, urls }: { post: FeedPost; urls: Record<string, string> }) {
  const src = post.media_path ? urls[post.media_path] : undefined;
  const avatar = post.author_avatar ? urls[post.author_avatar] : undefined;
  return (
    <article className="glass-panel overflow-hidden rounded-3xl">
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 p-4">
        <Link to="/echo/$memberId" params={{ memberId: post.owner_id }} className="size-11 shrink-0 overflow-hidden rounded-full bg-muted">
          {avatar ? <img src={avatar} alt={post.author_name} loading="lazy" className="size-full object-cover" />
            : <span className="flex size-full items-center justify-center text-sm font-semibold">{initials(post.author_name)}</span>}
        </Link>
        <div className="min-w-0">
          <Link to="/echo/$memberId" params={{ memberId: post.owner_id }} className="block truncate font-semibold">{post.author_name}</Link>
          <p className="truncate text-xs text-muted-foreground">
            {new Date(post.created_at).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}
            {post.author_country ? ` · ${post.author_country}` : ""}{post.emotion ? ` · ${post.emotion}` : ""}
          </p>
        </div>
      </header>
      {src && post.kind === "photo" && <img src={src} alt={post.title} loading="lazy" className="max-h-[32rem] w-full object-cover" />}
      {src && post.kind === "video" && <video src={src} controls preload="none" className="max-h-[32rem] w-full bg-background" />}
      {src && post.kind === "audio" && <audio src={src} controls preload="none" className="mx-4 w-[calc(100%-2rem)]" />}
      <div className="p-4">
        <h3 className="text-2xl">{post.title}</h3>
        {post.body && <p className="mt-2 line-clamp-5 whitespace-pre-line text-muted-foreground">{post.body}</p>}
        <div className="mt-4 flex gap-5 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5"><Heart className="size-4" /> {post.like_count}</span>
          <span className="flex items-center gap-1.5"><MessageCircle className="size-4" /> {post.comment_count}</span>
        </div>
      </div>
    </article>
  );
}

function MemorialArt({ entry, url }: { entry: ArchiveEntry; url: string | undefined }) {
  return (
    <Link to="/archive/$number" params={{ number: profileSlug(entry.profile_number) }}
      className="memorial memorial-stone relative isolate block overflow-hidden rounded-t-[10rem] rounded-b-3xl px-6 pb-8 pt-10 text-center transition hover:-translate-y-0.5">
      <img src={marble.url} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover opacity-40" />
      <p className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.25em] text-memorial-gold"><Landmark className="size-3.5" /> In loving memory</p>
      <div className="mx-auto mt-5 size-28 overflow-hidden rounded-full border-2 border-memorial-gold/60 bg-memorial">
        {url ? <img src={url} alt={entry.full_name} loading="lazy" className="size-full object-cover sepia-[.25]" />
          : <span className="flex size-full items-center justify-center text-3xl text-memorial-gold">{initials(entry.full_name)}</span>}
      </div>
      <h3 className="memorial-inscription mt-4 text-3xl">{entry.full_name}</h3>
      <p className="mt-1 text-memorial-gold">{lifespan(entry.date_of_birth, entry.date_of_death)}</p>
      {entry.biography && <p className="mx-auto mt-3 line-clamp-3 max-w-md italic text-memorial-muted">{entry.biography}</p>}
      <p className="mt-4 text-xs text-memorial-muted">{formatProfileNumber(entry.profile_number)} · Visit memorial →</p>
    </Link>
  );
}
