import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { formatDistanceToNowStrict } from "date-fns";
import { Button } from "@/components/ui/button";
import { MemberAvatar } from "@/components/lifeecho/member-avatar";
import { NewChatDialog } from "@/components/lifeecho/new-chat-dialog";
import { ensureCompleteProfile, useMediaUrls } from "@/lib/archive";
import { useAuth } from "@/lib/auth-context";
import { conversationName } from "@/lib/message-rules";
import { conversationsQuery, useMessagesRealtime } from "@/lib/messages";
import cover from "@/assets/profile-cover.webp.asset.json";

export const Route = createFileRoute("/_authenticated/messages/")({
  head: () => ({
    meta: [
      { title: "Messages — Atternis Life" },
      { name: "description", content: "Private and group chats with other Atternis Life members." },
      { property: "og:title", content: "Messages — Atternis Life" },
      { property: "og:description", content: "Private and group chats with other Atternis Life members." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([ensureCompleteProfile(context.queryClient), context.queryClient.ensureQueryData(conversationsQuery())]);
  },
  errorComponent: MessagesError,
  notFoundComponent: () => <p className="mx-auto max-w-2xl px-5 py-16 text-muted-foreground">This page doesn't exist.</p>,
  component: MessagesPage,
});

function MessagesError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-2xl px-5 py-16">
      <p className="text-lg text-muted-foreground">Your messages didn't load.</p>
      <Button className="mt-4 rounded-full" variant="outline" onClick={() => { void router.invalidate(); reset(); }}>
        Try again
      </Button>
    </div>
  );
}

function MessagesPage() {
  const { user } = useAuth();
  const { data: conversations } = useSuspenseQuery(conversationsQuery());
  const { data: urls } = useMediaUrls(conversations.map((c) => c.other_avatar));
  useMessagesRealtime(null);

  return (
    <div className="relative isolate min-h-[calc(100dvh-4rem)] overflow-hidden">
      {/* Same world map as the profile cover, dimmed so chat names stay readable. */}
      <img src={cover.url} alt="" aria-hidden draggable={false} fetchPriority="high" className="pointer-events-none absolute inset-0 -z-10 size-full select-none object-cover opacity-45" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-background/30 via-background/60 to-background" />
    <div className="mx-auto max-w-2xl px-5 py-8 pb-28 lg:pb-12">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="truncate font-display text-3xl font-semibold min-[360px]:text-4xl">Messages</h1>
        <NewChatDialog />
      </div>
      {conversations.length === 0 ? (
        <p className="mt-10 text-lg text-muted-foreground">
          No chats yet. Start one with a member from Community, or bring several together in a group.
        </p>
      ) : (
        <ul className="mt-6 grid gap-1">
          {conversations.map((c) => {
            const name = conversationName({ isGroup: c.is_group, title: c.title, otherName: c.other_name });
            const unread = Number(c.unread_count ?? 0);
            const preview = c.last_body
              ? `${c.last_sender_id === user?.id ? "You: " : c.is_group && c.last_sender_name ? `${c.last_sender_name}: ` : ""}${c.last_body}`
              : c.is_group ? `${c.member_count} members` : "No messages yet";
            return (
              <li key={c.id}>
                <Link
                  to="/messages/$conversationId"
                  params={{ conversationId: c.id }}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-secondary"
                >
                  <MemberAvatar url={c.other_avatar ? urls?.[c.other_avatar] : undefined} name={name} group={c.is_group} />
                  <span className="min-w-0">
                    <span className={`block truncate text-xl ${unread ? "font-semibold" : ""}`}>{name}</span>
                    <span className={`block truncate text-base ${unread ? "text-foreground" : "text-muted-foreground"}`}>{preview}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className="post-metadata text-sm text-muted-foreground">
                      {c.last_body ? formatDistanceToNowStrict(new Date(c.last_message_at)) : ""}
                    </span>
                    {unread > 0 && (
                      <span className="rounded-full bg-primary px-2 text-sm font-semibold text-primary-foreground" aria-label={`${unread} unread`}>
                        {unread}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
    </div>
  );
}
