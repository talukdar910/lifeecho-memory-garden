import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddMemoryDialog } from "@/components/lifeecho/add-memory-dialog";
import { ArchiveSpotlight } from "@/components/lifeecho/archive-spotlight";
import { archiveListQuery, ensureCompleteProfile, useMediaUrls } from "@/lib/archive";
import { communityFeedQuery, communityPosts, livingMembersQuery, weaveTimeline, type FeedPost, type LivingMember } from "@/lib/community";
import { FICTIONAL_LIVES } from "@/lib/fictional-lives";
import { FictionalLifeCard } from "@/components/lifeecho/fictional-life-card";
import { TranslateButton, type Translation } from "@/components/lifeecho/memory-tools";
import { PostInteractions } from "@/components/lifeecho/post-interactions";

export const Route = createFileRoute("/_authenticated/community")({
  head: () => ({
    meta: [
      { title: "Community — Atternis Life" },
      { name: "description", content: "Discover living members' public moments and clearly identified fictional stories in English, French and Japanese." },
      { property: "og:title", content: "Community — Atternis Life" },
      { property: "og:description", content: "Living members' public memories and a multilingual fictional story collection." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    // Ask for the profile and the page's data together, so the first screen arrives one round trip sooner.
    await Promise.all([
      ensureCompleteProfile(context.queryClient),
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
  const visiblePosts = communityPosts(weaveTimeline(posts, memorials));
  const media = useMediaUrls([
    ...visiblePosts.flatMap((p) => [p.media_path, p.author_avatar]),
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
      <div className="mx-auto max-w-2xl px-4 py-3 sm:px-6 sm:py-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <div className="min-w-0">
            <p className="eyebrow">The living community</p>
            <h1 className="mt-1 text-2xl sm:text-3xl">Shared lives</h1>
          </div>
          <div className="flex flex-col items-center gap-1">
            <AddMemoryDialog floating />
            <Button asChild variant="editorial" className="shrink-0 px-2 text-base">
              <Link to="/dashboard">My memories</Link>
            </Button>
          </div>
        </div>

        <LivingStrip members={members.data ?? []} urls={urls} />

        <div className="mt-5 space-y-5 sm:mt-7 sm:space-y-7">
          {visiblePosts.slice(0, 2).map((post, i) => <PostCard key={post.id} post={post} urls={urls} first={i === 0} />)}
          {FICTIONAL_LIVES.map((life, index) => {
            const post = visiblePosts[index + 2];
            return (
            <div key={life.id} className="space-y-5 sm:space-y-7">
              <FictionalLifeCard life={life} />
              {post && <PostCard key={post.id} post={post} urls={urls} />}
            </div>
            );
          })}
          {visiblePosts.slice(FICTIONAL_LIVES.length + 2).map((post) => <PostCard key={post.id} post={post} urls={urls} />)}
          <div ref={sentinel} className="py-6 text-center text-sm text-muted-foreground">
              {isFetchingNextPage ? "Loading more moments…" : hasNextPage ? "" : "You're all caught up."}
          </div>
        </div>
      </div>
    </div>
  );
}

function LivingStrip({ members, urls }: { members: LivingMember[]; urls: Record<string, string> }) {
  if (!members.length) return null;
  return (
    <section className="mt-5 sm:mt-7">
      <h2 className="flex items-center gap-2 text-lg"><Sparkles className="size-4 shrink-0 text-matte-gold" /> Living members</h2>
      <div className="mt-2 flex snap-x gap-2 overflow-x-auto pb-1">
        {members.map((m) => (
          <Link key={m.id} to="/echo/$memberId" params={{ memberId: m.id }}
            className="w-16 min-w-0 shrink-0 snap-start text-center transition hover:-translate-y-0.5 sm:w-20">
            <div className="mx-auto size-12 overflow-hidden rounded-full bg-muted sm:size-14">
              {m.avatar_path && urls[m.avatar_path] ? (
                <img src={urls[m.avatar_path]} alt={m.full_name} loading="lazy" className="size-full object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center text-lg font-semibold">{initials(m.full_name)}</span>
              )}
            </div>
            <p className="serif mt-1 truncate text-sm">{m.full_name}</p>
            <p className="post-metadata truncate text-muted-foreground">{m.public_count} {m.public_count === 1 ? "moment" : "moments"}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

function PostCard({ post, urls, first = false }: { post: FeedPost | null | undefined; urls: Record<string, string>; /** The post seen first: its photo loads ahead of the rest. */ first?: boolean }) {
  const [translation, setTranslation] = useState<Translation | null>(null);
  if (!post) return null;
  const title = translation?.title ?? post.title;
  const body = translation ? translation.body : post.body;
  const src = post.media_path ? urls[post.media_path] : undefined;
  const avatar = post.author_avatar ? urls[post.author_avatar] : undefined;
  return (
    <article className="glass-post">
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 pb-2">
        <Link to="/echo/$memberId" params={{ memberId: post.owner_id }} className="size-10 shrink-0 overflow-hidden rounded-full bg-muted">
          {avatar ? <img src={avatar} alt={post.author_name} loading="lazy" className="size-full object-cover" />
            : <span className="flex size-full items-center justify-center text-sm font-semibold">{initials(post.author_name)}</span>}
        </Link>
        <div className="min-w-0">
          <Link to="/echo/$memberId" params={{ memberId: post.owner_id }} className="block truncate font-semibold">{post.author_name}</Link>
          <p className="post-metadata text-muted-foreground">
            {new Date(post.created_at).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}
            {post.author_country ? ` · ${post.author_country}` : ""}{post.emotion && <span className="text-post-category"> · {post.emotion}</span>}
          </p>
        </div>
      </header>
      {src && post.kind === "photo" && <img src={src} alt={title} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"} className="floating-media max-h-[32rem] w-full rounded-lg object-cover" />}
      {src && post.kind === "video" && <video src={src} controls preload="none" className="floating-media max-h-[32rem] w-full rounded-lg bg-background" />}
      {src && post.kind === "audio" && <audio src={src} controls preload="none" className="floating-media mx-4 w-[calc(100%-2rem)]" />}
      <div className={src ? "pt-3" : "pt-1"}>
        <h3 className="text-lg">{title}</h3>
        {body && <p lang={translation?.language} className="mt-2 text-[0.95rem] leading-relaxed whitespace-pre-line text-muted-foreground">{body}</p>}
        <div className="mt-3 text-xs">
          <TranslateButton memoryId={post.id} translation={translation} onChange={setTranslation} />
        </div>
        <PostInteractions post={post} />
      </div>
    </article>
  );
}

