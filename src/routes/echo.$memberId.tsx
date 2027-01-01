import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { format } from "date-fns";
import { Globe2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MemoryCard } from "@/components/lifeecho/memory-card";
import { StatusBadge } from "@/components/lifeecho/status-badge";
import { useAuth } from "@/lib/auth-context";
import { useMediaUrls } from "@/lib/archive";
import { countryName } from "@/lib/locales";
import { getPublicEcho } from "@/lib/public-echo.functions";
import cover from "@/assets/profile-cover.webp.asset.json";

export const Route = createFileRoute("/echo/$memberId")({
  loader: async ({ params }) => {
    const res = await getPublicEcho({ data: { memberId: params.memberId } }).catch(() => null);
    if (!res?.member) throw notFound();
    return res;
  },
  head: ({ loaderData }) => {
    const name = loaderData?.member?.full_name;
    const title = name ? `${name}'s public memories — Atternis Life` : "Public memories — Atternis Life";
    const description = name
      ? `Stories, photos and moments ${name} chose to share openly on Atternis Life.`
      : "Memories shared openly on Atternis Life.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="text-4xl font-semibold">Nothing shared here</h1>
      <p className="mt-3 text-muted-foreground">This member hasn't shared any public memories, or the link is wrong.</p>
      <Button asChild variant="glass" className="mt-6">
        <Link to="/">Discover Atternis Life</Link>
      </Button>
    </div>
  ),
  component: PublicEcho,
});

function PublicEcho() {
  const { member, memories } = Route.useLoaderData();
  const m = member!;
  const { user } = useAuth();
  const { data: urls } = useMediaUrls([m.avatar_path, ...memories.map((x) => x.media_path)]);
  return (
    <div className="profile-noir min-h-[calc(100dvh-4rem)] bg-background text-foreground">
      {/* Same cover and centred header as the member's own profile. */}
      <header className="relative mx-auto max-w-2xl overflow-hidden px-5 pt-10 text-center">
        <img src={cover.url} alt="" aria-hidden draggable={false} fetchPriority="high" className="pointer-events-none absolute inset-x-0 top-0 h-72 w-full select-none object-cover opacity-60 md:mask-[linear-gradient(90deg,transparent,black_18%,black_82%,transparent)]" />
        <div aria-hidden className="absolute inset-x-0 top-0 h-72 bg-linear-to-b from-transparent via-transparent to-background" />
        <div className="relative">
          <p className="eyebrow inline-flex items-center gap-1.5">
            <Globe2 className="size-3.5" /> Public memories
          </p>
          <div className="profile-portrait mx-auto mt-4 size-44 overflow-hidden rounded-full border-2 border-background bg-card">
            {m.avatar_path && urls?.[m.avatar_path] && (
              <img src={urls[m.avatar_path]} alt={m.full_name ?? ""} className="size-full object-cover" />
            )}
          </div>
          <h1 className="mt-5 text-4xl font-semibold text-primary">{m.full_name}</h1>
          <div className="mt-2"><StatusBadge status={m.status} /></div>
          <p className="mt-2 text-sm text-muted-foreground">
            {[countryName(m.country), `Member since ${format(new Date(m.member_since), "MMMM yyyy")}`]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <svg aria-hidden viewBox="0 0 400 40" preserveAspectRatio="none" className="mt-4 h-9 w-full text-primary">
            <defs>
              <linearGradient id="echo-chevron" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="currentColor" stopOpacity="0" />
                <stop offset="0.5" stopColor="currentColor" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon points="0,2 200,30 400,2 200,38" fill="url(#echo-chevron)" />
          </svg>
        </div>
      </header>
      {m.bio && (
        <section className="mx-auto mt-6 max-w-2xl px-6">
          <h2 className="text-2xl font-medium text-primary">About {(m.full_name ?? "").trim().split(/\s+/)[0] || "this member"}</h2>
          <p className="mt-2 whitespace-pre-line text-lg leading-snug">{m.bio}</p>
        </section>
      )}
      <div className="mx-auto max-w-6xl px-5 pb-12">
      {memories.length > 0 && <h2 className="mx-auto mt-9 max-w-2xl px-1 text-2xl font-medium text-primary">Memories</h2>}
      <div className="mt-4 columns-1 gap-4 space-y-4 sm:columns-2 lg:columns-3">
        {memories.map((x) => (
          <MemoryCard
            key={x.id}
            memory={x}
            url={x.media_path ? urls?.[x.media_path] : undefined}
            reportable={!!user && user.id !== m.id}
          />
        ))}
      </div>
      {!user && memories.length > 0 && (
        <p className="mt-8 text-center text-sm text-muted-foreground">
          <Link to="/auth" className="text-primary hover:underline">Sign in</Link> to read these memories in your own language.
        </p>
      )}
      {!user && (
        <div className="glass-panel mt-16 rounded-3xl px-6 py-10 text-center">
          <h2 className="text-3xl font-semibold">Your Life. Your Emotions. Your Legacy.</h2>
          <p className="mt-2 text-muted-foreground">Keep your own memories safe — privately, for your legacy, or for the world.</p>
          <Button asChild variant="hero" size="lg" className="mt-6 rounded-full">
            <Link to="/auth" search={{ mode: "signup" }}>Create your Atternis Life</Link>
          </Button>
        </div>
      )}
      </div>
    </div>
  );
}
