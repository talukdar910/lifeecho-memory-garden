import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseInfiniteQuery, useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Globe2,
  Heart,
  Image,
  Loader2,
  RefreshCw,
  Users,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddMemoryDialog } from "@/components/lifeecho/add-memory-dialog";
import { ArchiveSpotlight } from "@/components/lifeecho/archive-spotlight";
import { MemberAvatar } from "@/components/lifeecho/member-avatar";
import { SocialPost } from "@/components/lifeecho/social-post";
import { ensureCompleteProfile, profileQuery, useMediaUrls } from "@/lib/archive";
import {
  communityFeedQuery,
  communityMembersQuery,
  visibleFeedPosts,
  type FeedFilter,
} from "@/lib/community";
import { countryName } from "@/lib/locales";

export const Route = createFileRoute("/_authenticated/community")({
  head: () => ({
    meta: [
      { title: "Community · Life, shared — LifeEcho" },
      {
        name: "description",
        content:
          "Discover public stories, photos and videos from living LifeEcho members. Share a moment, leave a thought and connect through real lives.",
      },
      { property: "og:title", content: "Community · Life, shared — LifeEcho" },
      {
        property: "og:description",
        content:
          "Real people, meaningful moments. Discover the LifeEcho community and connect through public memories.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await ensureCompleteProfile(context.queryClient);
    await Promise.all([
      context.queryClient.ensureInfiniteQueryData(communityFeedQuery()),
      context.queryClient.ensureQueryData(communityMembersQuery()),
    ]);
  },
  errorComponent: CommunityError,
  component: CommunityPage,
});

function CommunityError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-lg px-5 py-20 text-center">
      <h1 className="text-2xl">Community couldn't load</h1>
      <p className="mt-3 text-muted-foreground">Your memories are safe. Please try again.</p>
      <Button
        className="mt-5"
        onClick={async () => {
          await router.invalidate();
          reset();
        }}
      >
        <RefreshCw /> Try again
      </Button>
    </div>
  );
}

const filters: { value: FeedFilter; label: string; icon: typeof Globe2 }[] = [
  { value: "all", label: "All moments", icon: Globe2 },
  { value: "stories", label: "Stories", icon: BookOpen },
  { value: "photo", label: "Photos", icon: Image },
  { value: "video", label: "Videos", icon: Video },
];

function CommunityPage() {
  const feed = useSuspenseInfiniteQuery(communityFeedQuery());
  const { data: members } = useSuspenseQuery(communityMembersQuery());
  const { data: me } = useSuspenseQuery(profileQuery());
  const [filter, setFilter] = useState<FeedFilter>("all");
  const sentinel = useRef<HTMLDivElement>(null);
  const posts = visibleFeedPosts(feed.data.pages, filter);
  const people = members.filter((member) => member.id !== me.userId).slice(0, 8);
  const { data: urls } = useMediaUrls([
    me.profile?.avatar_url,
    ...feed.data.pages.flatMap((page) =>
      page.flatMap((post) => [post.author_avatar, post.media_path]),
    ),
    ...people.map((member) => member.avatar_path),
  ]);
  const name = me.profile?.full_name ?? me.profile?.display_name ?? "Your profile";

  useEffect(() => {
    const element = sentinel.current;
    if (!element || !feed.hasNextPage || feed.isFetchNextPageError) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !feed.isFetching) void feed.fetchNextPage();
      },
      { rootMargin: "400px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [
    feed.hasNextPage,
    feed.isFetching,
    feed.fetchNextPage,
    feed.isFetchNextPageError,
    posts.length,
  ]);

  return (
    <div className="bg-background">
      <ArchiveSpotlight compact />
      <div className="mx-auto max-w-6xl px-4 pt-7 pb-12 sm:px-5">
        <header className="mb-7 flex items-start justify-between gap-3">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-primary">
              <span className="size-1.5 rounded-full bg-success" /> THE LIVING COMMUNITY
            </p>
            <h1 className="text-3xl font-bold sm:text-4xl">Life, shared.</h1>
            <p className="mt-2 text-sm text-muted-foreground">Real people. Moments that matter.</p>
          </div>
          <div className="flex shrink-0 flex-col items-center gap-1">
            <AddMemoryDialog />
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="font-sans font-normal text-muted-foreground"
            >
              <Link to="/dashboard">My memories</Link>
            </Button>
          </div>
        </header>
        <div className="grid items-start gap-7 lg:grid-cols-[180px_minmax(0,1fr)_230px]">
          <aside className="sticky top-24 hidden lg:block" aria-label="Your community">
            <Link to="/profile" className="flex items-center gap-3 border-b border-border pb-5">
              <MemberAvatar name={name} url={urls?.[me.profile?.avatar_url ?? ""]} />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Your profile <ArrowRight className="inline size-3" />
                </p>
              </div>
            </Link>
            <nav className="mt-5 grid gap-2">
              <Button asChild variant="secondary" className="justify-start">
                <Link to="/community">
                  <Globe2 /> News feed
                </Link>
              </Button>
              <Button asChild variant="ghost" className="justify-start text-muted-foreground">
                <Link to="/lives">
                  <Users /> Living timelines
                </Link>
              </Button>
              <Button asChild variant="ghost" className="justify-start text-muted-foreground">
                <Link to="/dashboard">
                  <BookOpen /> My memories
                </Link>
              </Button>
            </nav>
            <p className="mt-8 border-t border-border pt-5 font-display text-xl text-muted-foreground">
              Your Life.
              <br />
              Your Emotions.
              <br />
              <span className="text-primary">Your Legacy.</span>
            </p>
          </aside>
          <div className="min-w-0 space-y-5">
            <section
              aria-label="Share a moment"
              className="rounded-lg border border-border bg-card p-4"
            >
              <div className="flex items-center gap-3">
                <Link to="/profile" aria-label="Your profile">
                  <MemberAvatar name={name} url={urls?.[me.profile?.avatar_url ?? ""]} />
                </Link>
                <AddMemoryDialog
                  trigger={
                    <Button
                      variant="ghost"
                      className="h-11 min-w-0 flex-1 justify-start overflow-hidden bg-secondary text-sm font-normal text-muted-foreground"
                    >
                      <span className="truncate">What's a moment worth keeping?</span>
                    </Button>
                  }
                />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1 border-t border-border pt-3">
                <AddMemoryDialog
                  initialKind="photo"
                  trigger={
                    <Button variant="ghost" className="text-muted-foreground">
                      <Image className="text-primary" /> Photo
                    </Button>
                  }
                />
                <AddMemoryDialog
                  initialKind="video"
                  trigger={
                    <Button variant="ghost" className="text-muted-foreground">
                      <Video className="text-memorial-gold" /> Video
                    </Button>
                  }
                />
                <AddMemoryDialog
                  initialKind="thought"
                  trigger={
                    <Button variant="ghost" className="text-muted-foreground">
                      <Heart className="text-primary-glow" /> Feeling
                    </Button>
                  }
                />
              </div>
            </section>
            {people.length > 0 && (
              <section className="lg:hidden" aria-label="Discover members">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold">People & their stories</h2>
                  <Button asChild variant="link" size="sm" className="h-auto p-0 text-xs">
                    <Link to="/lives">
                      Discover <ArrowRight />
                    </Link>
                  </Button>
                </div>
                <div className="flex gap-4 overflow-x-auto pb-2">
                  {people.map((person) => (
                    <Link
                      key={person.id}
                      to="/echo/$memberId"
                      params={{ memberId: person.id }}
                      className="flex w-20 shrink-0 flex-col items-center gap-2 text-center"
                    >
                      <MemberAvatar
                        name={person.full_name}
                        url={urls?.[person.avatar_path]}
                        className="size-14"
                      />
                      <span className="line-clamp-2 text-xs font-medium">{person.full_name}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
            <div
              className="flex items-center gap-1 border-b border-border pb-3"
              role="group"
              aria-label="Filter publications"
            >
              {filters.map(({ value, label, icon: Icon }) => (
                <Button
                  key={value}
                  variant={filter === value ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  className="min-w-0 px-2 text-xs sm:px-3"
                >
                  <Icon className="hidden sm:block" />
                  {label}
                </Button>
              ))}
              <Button
                variant="ghost"
                size="icon"
                className="ml-auto shrink-0 text-muted-foreground"
                title="Refresh feed"
                aria-label="Refresh feed"
                disabled={feed.isFetching}
                onClick={() => feed.refetch()}
              >
                <RefreshCw
                  className={feed.isFetching && !feed.isFetchingNextPage ? "animate-spin" : ""}
                />
              </Button>
            </div>
            <section className="space-y-5" aria-label="Public news feed">
              {posts.map((post) => (
                <SocialPost
                  key={post.id}
                  post={post}
                  avatarUrl={urls?.[post.author_avatar]}
                  mediaUrl={urls?.[post.media_path]}
                />
              ))}
              {posts.length === 0 && (
                <div className="py-10 text-center">
                  <BookOpen className="mx-auto size-8 text-primary" />
                  <h2 className="mt-4 text-xl">
                    {filter === "all"
                      ? "The next chapter starts with you"
                      : "No moments of this kind yet"}
                  </h2>
                  <p className="mt-3 text-sm text-muted-foreground">
                    {filter === "all"
                      ? "No public moments have been shared yet."
                      : "Explore the other moments shared by the community."}
                  </p>
                  {filter !== "all" && (
                    <Button variant="ghost" className="mt-4" onClick={() => setFilter("all")}>
                      View all moments <ArrowRight />
                    </Button>
                  )}
                </div>
              )}
            </section>
            <div ref={sentinel} className="flex min-h-12 justify-center py-2">
              {feed.hasNextPage ? (
                <Button
                  variant="outline"
                  disabled={feed.isFetchingNextPage}
                  onClick={() => feed.fetchNextPage()}
                >
                  {feed.isFetchingNextPage ? (
                    <>
                      <Loader2 className="animate-spin" /> Loading moments…
                    </>
                  ) : feed.isFetchNextPageError ? (
                    "Try loading more again"
                  ) : (
                    "More moments"
                  )}
                </Button>
              ) : (
                posts.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    You're up to date · Every life leaves an echo
                  </p>
                )
              )}
            </div>
            {feed.isRefetchError && (
              <p role="alert" className="text-center text-sm text-muted-foreground">
                Couldn't refresh the feed. Your loaded moments are still here.
              </p>
            )}
          </div>
          <aside className="sticky top-24 hidden lg:block" aria-label="Discover members">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h2 className="text-sm font-bold">People & their stories</h2>
              <Users className="size-4 text-primary" />
            </div>
            <ul className="mt-5 space-y-5">
              {people.map((person) => (
                <li key={person.id}>
                  <Link
                    to="/echo/$memberId"
                    params={{ memberId: person.id }}
                    className="group flex items-center gap-3"
                  >
                    <MemberAvatar name={person.full_name} url={urls?.[person.avatar_path]} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold group-hover:text-primary">
                        {person.full_name}
                      </p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {countryName(person.country) || `${person.public_count} moments shared`}
                      </p>
                    </div>
                    <ArrowRight className="ml-auto size-3 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
            {people.length === 0 && (
              <p className="mt-5 text-sm text-muted-foreground">
                New voices will appear here as members share publicly.
              </p>
            )}
            <Button asChild variant="outline" className="mt-6 w-full">
              <Link to="/lives">
                Discover the community <ArrowRight />
              </Link>
            </Button>
            <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
              LifeEcho · Your Life. Your Emotions. Your Legacy.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
