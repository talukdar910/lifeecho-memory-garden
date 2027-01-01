import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from "react";
import { createFileRoute, Link, notFound, useNavigate, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseInfiniteQuery, useSuspenseQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Ban, ChevronLeft, Flag, Loader2, LogOut, Mic, MoreHorizontal, Paperclip, SendHorizontal, Square, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { AddMembersDialog } from "@/components/lifeecho/add-members-dialog";
import { MemberAvatar } from "@/components/lifeecho/member-avatar";
import { ensureCompleteProfile, useMediaUrls } from "@/lib/archive";
import { useAuth } from "@/lib/auth-context";
import { MAX_MESSAGE_LENGTH, MAX_VOICE_SECONDS, conversationName, validateAttachment, validateMessage, voiceLength } from "@/lib/message-rules";
import { canRecordVoice, useVoiceRecorder } from "@/lib/voice-recorder";
import {
  blockMember,
  conversationMembersQuery,
  conversationMessagesQuery,
  conversationsQuery,
  leaveConversation,
  markConversationRead,
  reportMessage,
  sendMessage,
  type OutgoingAttachment,
  useMessagesRealtime,
} from "@/lib/messages";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/_authenticated/messages/$conversationId")({
  head: () => ({
    meta: [
      { title: "Chat — Atternis Life" },
      { name: "description", content: "A private conversation between Atternis Life members." },
      { property: "og:title", content: "Chat — Atternis Life" },
      { property: "og:description", content: "A private conversation between Atternis Life members." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ context, params }) => {
    if (!UUID.test(params.conversationId)) throw notFound();
    await ensureCompleteProfile(context.queryClient);
    const list = await context.queryClient.fetchQuery(conversationsQuery());
    if (!list.some((c) => c.id === params.conversationId)) throw notFound();
    await Promise.all([
      context.queryClient.ensureInfiniteQueryData(conversationMessagesQuery(params.conversationId)),
      context.queryClient.ensureQueryData(conversationMembersQuery(params.conversationId)),
    ]);
  },
  errorComponent: ChatError,
  notFoundComponent: ChatMissing,
  component: ChatPage,
});

function ChatMissing() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-16">
      <p className="text-lg text-muted-foreground">This chat isn't available.</p>
      <Button asChild className="mt-4 rounded-full" variant="outline"><Link to="/messages">Back to messages</Link></Button>
    </div>
  );
}

function ChatError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-2xl px-5 py-16">
      <p className="text-lg text-muted-foreground">This chat didn't load.</p>
      <Button className="mt-4 rounded-full" variant="outline" onClick={() => { void router.invalidate(); reset(); }}>Try again</Button>
    </div>
  );
}

function ChatPage() {
  const { conversationId } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: conversations = [] } = useQuery(conversationsQuery());
  const { data: members } = useSuspenseQuery(conversationMembersQuery(conversationId));
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useSuspenseInfiniteQuery(conversationMessagesQuery(conversationId));
  const messages = data.pages.flat().reverse();
  const { data: urls } = useMediaUrls(messages.flatMap((m) => [m.sender_avatar, m.attachment_path]));
  const conversation = conversations.find((c) => c.id === conversationId);
  const isGroup = conversation?.is_group ?? members.length > 2;
  const name = conversation
    ? conversationName({ isGroup: conversation.is_group, title: conversation.title, otherName: conversation.other_name })
    : "Chat";
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [pending, setPending] = useState<(OutgoingAttachment & { preview: string; seconds?: number }) | null>(null);
  const [voiceReady, setVoiceReady] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);

  function attach(next: (OutgoingAttachment & { seconds?: number }) | null) {
    setPending((old) => {
      if (old) URL.revokeObjectURL(old.preview);
      return next ? { ...next, preview: URL.createObjectURL(next.blob) } : null;
    });
  }

  const voice = useVoiceRecorder((rec) => {
    const problem = validateAttachment("audio", { type: rec.contentType, size: rec.blob.size });
    if (problem) return void toast.error(problem);
    attach({ kind: "audio", blob: rec.blob, contentType: rec.contentType, extension: rec.extension, seconds: rec.seconds });
  });

  useEffect(() => setVoiceReady(canRecordVoice()), []);

  function pickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const problem = validateAttachment("image", file);
    if (problem) return void toast.error(problem);
    const subtype = (file.type.split("/")[1] ?? "jpg").replace(/[^a-z0-9]/g, "").slice(0, 8) || "jpg";
    attach({ kind: "image", blob: file, contentType: file.type, extension: subtype === "jpeg" ? "jpg" : subtype });
  }

  async function record() {
    try {
      await voice.start();
    } catch {
      toast.error("Allow the microphone in your browser to record a voice message.");
    }
  }
  const newestId = messages.at(-1)?.id;

  useMessagesRealtime(conversationId);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
    markConversationRead(conversationId)
      .then(() => qc.invalidateQueries({ queryKey: ["conversations"] }))
      .catch(() => undefined);
  }, [conversationId, newestId, qc]);

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (voice.recording) return;
    const problem = validateMessage(draft, !!pending);
    if (problem) return void toast.error(problem);
    setBusy(true);
    try {
      await sendMessage(conversationId, draft.trim(), pending ?? undefined);
      setDraft("");
      attach(null);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["messages", conversationId] }),
        qc.invalidateQueries({ queryKey: ["conversations"] }),
      ]);
    } catch (error) {
      const denied = typeof error === "object" && error !== null && "code" in error && error.code === "42501";
      toast.error(denied ? "This member can no longer receive messages." : "Your message wasn't sent. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submit();
    }
  }

  async function report(messageId: string) {
    const reason = window.prompt("What is wrong with this message?")?.trim();
    if (!reason) return;
    if (reason.length < 3) return void toast.error("Say in a few words what is wrong.");
    try {
      await reportMessage(messageId, reason.slice(0, 500));
      toast.success("Report sent to the Atternis Life team.");
    } catch {
      toast.error("Your report wasn't sent. Try again.");
    }
  }

  async function leave() {
    if (!window.confirm(`Leave "${name}"? You won't receive its messages any more.`)) return;
    try {
      await leaveConversation(conversationId);
      qc.removeQueries({ queryKey: ["messages", conversationId] });
      await qc.invalidateQueries({ queryKey: ["conversations"] });
      await navigate({ to: "/messages" });
    } catch {
      toast.error("You're still in the group. Try again.");
    }
  }

  async function block() {
    const other = conversation?.other_id;
    if (!other || !window.confirm(`Block ${name}? This chat disappears and they can't message you.`)) return;
    try {
      await blockMember(other);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["conversations"] }),
        qc.invalidateQueries({ queryKey: ["community-feed"] }),
      ]);
      toast.success(`${name} blocked.`);
      await navigate({ to: "/messages" });
    } catch {
      toast.error(`${name} wasn't blocked. Try again.`);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col px-5 pt-4">
      <div className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-border/60 pb-3">
        <Button asChild variant="ghost" size="icon" className="text-primary" aria-label="Back to messages">
          <Link to="/messages"><ChevronLeft strokeWidth={1.5} className="size-6" /></Link>
        </Button>
        <MemberAvatar name={name} group={isGroup} size="size-10" />
        <div className="min-w-0">
          <h1 className="truncate font-display text-lg leading-tight font-semibold">{name}</h1>
          <p className="truncate text-sm leading-tight text-muted-foreground">
            {isGroup
              ? ["You", ...members.filter((m) => m.user_id !== user?.id).map((m) => m.full_name ?? "Former member")].join(", ")
              : "Private chat"}
          </p>
        </div>
        {(isGroup || conversation?.other_id) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="text-primary" aria-label="Chat options"><MoreHorizontal strokeWidth={1.5} /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {isGroup ? (
                <>
                  <DropdownMenuItem onSelect={() => setAdding(true)}><UserPlus /> Add people</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void leave()}><LogOut /> Leave group</DropdownMenuItem>
                </>
              ) : (
                <DropdownMenuItem onSelect={() => void block()}><Ban /> Block {name}</DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {isGroup && (
        <AddMembersDialog
          conversationId={conversationId}
          groupName={name}
          memberIds={members.map((m) => m.user_id)}
          open={adding}
          onOpenChange={setAdding}
        />
      )}

      <div className="flex min-h-[50dvh] flex-col gap-3 py-5" aria-live="polite">
        {hasNextPage && (
          <Button variant="ghost" className="self-center" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
            {isFetchingNextPage && <Loader2 className="animate-spin" />} Earlier messages
          </Button>
        )}
        {messages.length === 0 && <p className="mt-8 text-center text-lg text-muted-foreground">No messages yet. Say hello.</p>}
        {messages.map((m) => {
          const mine = m.sender_id === user?.id;
          const sender = m.sender_name ?? "Former member";
          return (
            <div key={m.id} className={`flex items-start gap-2 ${mine ? "flex-row-reverse" : ""}`}>
              {!mine && isGroup && (
                <MemberAvatar url={m.sender_avatar ? urls?.[m.sender_avatar] : undefined} name={sender} size="size-8" />
              )}
              <div className={`flex max-w-[80%] min-w-0 flex-col gap-1 ${mine ? "items-end" : "items-start"}`}>
                <div className="chat-bubble max-w-full rounded-md px-3.5 py-2 text-foreground">
                  {!mine && isGroup && <p className="text-sm font-semibold text-primary">{sender}</p>}
                  {m.attachment_path && m.attachment_kind === "image" && (
                    urls?.[m.attachment_path] ? (
                      <a href={urls[m.attachment_path]} target="_blank" rel="noreferrer" className="my-1 block">
                        <img src={urls[m.attachment_path]} alt={`Photo from ${mine ? "you" : sender}`} loading="lazy" className="size-56 max-w-full rounded-sm object-cover" />
                      </a>
                    ) : (
                      <div className="my-1 size-56 max-w-full animate-pulse rounded-sm bg-muted" />
                    )
                  )}
                  {m.attachment_path && m.attachment_kind === "audio" && (
                    <audio controls preload="none" src={urls?.[m.attachment_path]} aria-label={`Voice message from ${mine ? "you" : sender}`} className="my-1 h-10 w-56 max-w-full" />
                  )}
                  {m.body && <p className="text-lg leading-snug break-words whitespace-pre-wrap">{m.body}</p>}
                </div>
                <p className="post-metadata text-xs text-muted-foreground">{format(new Date(m.created_at), "d MMM, HH:mm")}</p>
              </div>
              {!mine && (
                <Button variant="ghost" size="icon" className="shrink-0 text-primary/60" aria-label={`Report this message from ${sender}`} onClick={() => void report(m.id)}>
                  <Flag strokeWidth={1.5} className="size-4" />
                </Button>
              )}
            </div>
          );
        })}
        <div ref={end} className="h-24 scroll-mb-40" />
      </div>

      <form
        onSubmit={submit}
        className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 -mx-5 border-t border-border/60 bg-background px-5 py-3 lg:bottom-0"
      >
        {pending && (
          <div className="chat-bubble mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md p-2">
            {pending.kind === "image" ? (
              <img src={pending.preview} alt="Photo to send" className="size-20 rounded-sm object-cover" />
            ) : (
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">Voice message · {voiceLength(pending.seconds ?? 0)}</p>
                <audio controls src={pending.preview} className="mt-1 h-10 w-full" />
              </div>
            )}
            <Button type="button" variant="ghost" size="icon" className="text-primary" aria-label={pending.kind === "image" ? "Remove photo" : "Remove voice message"} onClick={() => attach(null)}>
              <X strokeWidth={1.5} />
            </Button>
          </div>
        )}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-1">
          {voice.recording ? (
            <Button type="button" variant="ghost" size="icon" className="size-11 text-primary" aria-label="Discard recording" onClick={voice.cancel}>
              <X strokeWidth={1.5} />
            </Button>
          ) : (
            <Button type="button" variant="ghost" size="icon" className="size-11 text-primary" aria-label="Record a voice message" disabled={!voiceReady || busy} onClick={() => void record()}>
              <Mic strokeWidth={1.5} className="size-5" />
            </Button>
          )}
          <div className="chat-composer grid grid-cols-[minmax(0,1fr)_auto_auto] items-end gap-1 rounded-[1.75rem] p-1 pl-4 focus-within:ring-1 focus-within:ring-primary">
            {voice.recording ? (
              <p role="status" className="flex min-h-11 items-center gap-2 text-lg">
                <span aria-hidden="true" className="size-2.5 animate-pulse rounded-full bg-destructive" />
                Recording {voiceLength(voice.seconds)} / {voiceLength(MAX_VOICE_SECONDS)}
              </p>
            ) : (
              <Textarea
                aria-label="Your message"
                placeholder="Type a message…"
                rows={1}
                value={draft}
                maxLength={MAX_MESSAGE_LENGTH}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKey}
                className="max-h-40 min-h-11 resize-none border-0 bg-transparent px-0 py-2.5 text-lg shadow-none focus-visible:ring-0 dark:bg-transparent"
              />
            )}
            <input ref={photoInput} type="file" accept="image/*" className="hidden" onChange={pickPhoto} />
            {voice.recording ? (
              <span />
            ) : (
              <Button type="button" variant="ghost" size="icon" className="size-11 rounded-full text-primary" aria-label="Attach a photo" disabled={busy} onClick={() => photoInput.current?.click()}>
                <Paperclip strokeWidth={1.5} className="size-5" />
              </Button>
            )}
            {voice.recording ? (
              <Button type="button" variant="hero" size="icon" className="size-11 rounded-full" aria-label="Stop recording" onClick={voice.stop}>
                <Square strokeWidth={1.5} className="size-4" />
              </Button>
            ) : (
              <Button type="submit" variant="hero" size="icon" className="size-11 rounded-full" disabled={busy || (!draft.trim() && !pending)} aria-label="Send message">
                {busy ? <Loader2 className="animate-spin" /> : <SendHorizontal strokeWidth={1.5} />}
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
