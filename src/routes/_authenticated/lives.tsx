import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { communityMembersQuery } from "@/lib/community";
import { ensureCompleteProfile, useMediaUrls } from "@/lib/archive";
import { countryName } from "@/lib/locales";

const livesQuery = communityMembersQuery();

export const Route = createFileRoute("/_authenticated/lives")({
  loader: async ({ context }) => {
    await ensureCompleteProfile(context.queryClient);
    await context.queryClient.ensureQueryData(livesQuery);
  },
  head: () => ({
    meta: [
      { title: "Living timelines — LifeEcho" },
      {
        name: "description",
        content: "Read the life timelines LifeEcho members chose to share publicly.",
      },
      { property: "og:title", content: "Living timelines — LifeEcho" },
      { property: "og:description", content: "Real lives, shared by the people living them." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p className="mx-auto max-w-xl px-5 py-24 text-center text-muted-foreground">
      {error instanceof Error ? error.message : "Could not load timelines."}
    </p>
  ),
  notFoundComponent: () => <p className="py-24 text-center">Not found.</p>,
  component: LivesPage,
});

function LivesPage() {
  const { data: lives } = useSuspenseQuery(livesQuery);
  const { data: urls } = useMediaUrls(lives.map((l) => l.avatar_path));
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <p className="eyebrow">Living timelines</p>
      <h1 className="mt-2 text-4xl font-semibold md:text-5xl">
        Real lives, told by those living them
      </h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Members who chose to share their life moments publicly. Open a timeline to read their story
        from the beginning.
      </p>
      {lives.length === 0 ? (
        <div className="glass-panel mt-10 rounded-2xl px-6 py-12 text-center">
          <h2 className="text-2xl font-semibold">No public timelines yet</h2>
          <p className="mt-2 text-muted-foreground">
            Be the first: mark one of your memories as Public and it will start your timeline here.
          </p>
        </div>
      ) : (
        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {lives.map((l) => {
            const years =
              l.first_year && l.last_year
                ? l.first_year === l.last_year
                  ? `${l.first_year}`
                  : `${l.first_year} — ${l.last_year}`
                : null;
            return (
              <li key={l.id}>
                <Link
                  to="/echo/$memberId"
                  params={{ memberId: l.id }}
                  className="glass-panel grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl p-4 transition-colors hover:border-primary/50"
                >
                  <div className="size-16 shrink-0 overflow-hidden rounded-full bg-aurora">
                    {l.avatar_path && urls?.[l.avatar_path] && (
                      <img src={urls[l.avatar_path]} alt="" className="size-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-xl font-semibold">{l.full_name}</h2>
                    <p className="truncate text-sm text-muted-foreground">
                      {[countryName(l.country), years].filter(Boolean).join(" · ")}
                    </p>
                    <p className="mt-1 text-sm text-primary">
                      {l.public_count} {l.public_count === 1 ? "moment" : "moments"} shared
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
