import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, formatDistanceToNowStrict } from "date-fns";
import { Globe2, Heart, Loader2, MessageCircle, Send, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { removeMedia, useMediaUrls } from "@/lib/archive";
import { changeMemoryLike, memoryCommentsQuery, type FeedPost } from "@/lib/community";
import { countryName } from "@/lib/locales";
import type { Privacy } from "@/lib/memory-rules";
import { MemoryCard } from "./memory-card";
import { MemberAvatar } from "./member-avatar";

export function SocialPost({
  post,
  avatarUrl,
  mediaUrl,
}: {
  post: FeedPost;
  avatarUrl?: string | undefined;
  mediaUrl?: string | undefined;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [liking, setLiking] = useState(false);
  const [likeOverride, setLikeOverride] = useState<boolean | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const liked = likeOverride ?? post.liked_by_me;
  const likeCount = Math.max(
    0,
    Number(post.like_count) +
      (likeOverride === null || likeOverride === post.liked_by_me ? 0 : likeOverride ? 1 : -1),
  );
  const own = user?.id === post.owner_id;

  async function refresh() {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["community-feed"] }),
      qc.invalidateQueries({ queryKey: ["living-lives"] }),
      qc.invalidateQueries({ queryKey: ["my-memories"] }),
    ]);
  }

  async function toggleLike() {
    if (!user || liking) return;
    const previous = liked;
    setLikeOverride(!previous);
    setLiking(true);
    try {
      await changeMemoryLike(post.id, user.id, !previous);
      await qc.invalidateQueries({ queryKey: ["community-feed"] });
      setLikeOverride(null);
    } catch (error) {
      setLikeOverride(previous);
      toast.error(error instanceof Error ? error.message : "Could not update your reaction.");
    } finally {
      setLiking(false);
    }
  }

  async function share() {
    const url = `${window.location.origin}/echo/${post.owner_id}#memory-${post.id}`;
    try {
      if (navigator.share) await navigator.share({ title: post.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied.");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        toast.error("Could not share. Please try again.");
    }
  }

  async function changePrivacy(privacy: Privacy) {
    if (!own || busy) return;
    setBusy(true);
    try {
      const { error } = await supabase
        .from("life_memories")
        .update({ privacy })
        .eq("id", post.id)
        .eq("owner_id", post.owner_id);
      if (error) throw error;
      await refresh();
      toast.success("Visibility updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not change visibility.");
    } finally {
      setBusy(false);
    }
  }

  async function deletePost() {
    if (!own || busy) return;
    setBusy(true);
    try {
      const { error } = await supabase
        .from("life_memories")
        .delete()
        .eq("id", post.id)
        .eq("owner_id", post.owner_id);
      if (error) throw error;
      await removeMedia([post.media_path]);
      await refresh();
      setDeleting(false);
      toast.success("Memory deleted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete memory.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article
      aria-label={`${post.author_name}'s post: ${post.title}`}
      className="overflow-hidden rounded-lg border border-border bg-card"
    >
      <header className="flex items-center gap-3 px-4 pt-5 sm:px-5">
        <Link
          to="/echo/$memberId"
          params={{ memberId: post.owner_id }}
          aria-label={`Visit ${post.author_name}'s profile`}
        >
          <MemberAvatar name={post.author_name} url={avatarUrl} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            to="/echo/$memberId"
            params={{ memberId: post.owner_id }}
            className="block truncate text-sm font-bold hover:text-primary"
          >
            {post.author_name}
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <time
              dateTime={post.created_at}
              title={format(new Date(post.created_at), "d MMM yyyy, HH:mm")}
            >
              {formatDistanceToNowStrict(new Date(post.created_at), { addSuffix: true })}
            </time>
            {countryName(post.author_country) && (
              <>
                <span>·</span>
                <span>{countryName(post.author_country)}</span>
              </>
            )}
            <span>·</span>
            <Globe2 aria-label="Public" className="size-3" />
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-success" />{" "}
          <span className="hidden sm:inline">Living</span>
        </span>
      </header>
      <MemoryCard
        presentation="feed"
        memory={{ ...post, privacy: "public" }}
        url={mediaUrl}
        reportable={!own}
        showPrivacy={own}
        onPrivacyChange={own && !busy ? changePrivacy : undefined}
        onDelete={own && !busy ? () => setDeleting(true) : undefined}
      />
      <div
        className="mx-4 flex min-h-9 items-center justify-between border-b border-border pb-2 text-xs text-muted-foreground sm:mx-5"
        aria-live="polite"
      >
        <span className="inline-flex items-center gap-1.5">
          <Heart className="size-3.5 text-primary" /> {likeCount}{" "}
          {likeCount === 1 ? "like" : "likes"}
        </span>
        <Button
          variant="link"
          size="sm"
          className="h-auto p-0 text-xs text-muted-foreground"
          onClick={() => setCommentsOpen(!commentsOpen)}
        >
          {post.comment_count} {Number(post.comment_count) === 1 ? "comment" : "comments"}
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-1 p-2">
        <Button
          variant="ghost"
          aria-pressed={liked}
          disabled={liking || !user}
          className={liked ? "text-primary" : "text-muted-foreground"}
          onClick={toggleLike}
        >
          <Heart className={liked ? "fill-current" : ""} /> {liked ? "Liked" : "Like"}
        </Button>
        <Button
          variant="ghost"
          aria-expanded={commentsOpen}
          className="text-muted-foreground"
          onClick={() => setCommentsOpen(!commentsOpen)}
        >
          <MessageCircle /> Comment
        </Button>
        <Button variant="ghost" className="text-muted-foreground" onClick={share}>
          <Share2 /> Share
        </Button>
      </div>
      {commentsOpen && <PostComments postId={post.id} />}
      <Dialog
        open={deleting}
        onOpenChange={(open) => {
          if (!busy) setDeleting(open);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this memory?</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            This permanently removes the memory, its file and its comments.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={busy} onClick={() => setDeleting(false)}>
              Keep memory
            </Button>
            <Button variant="destructive" disabled={busy} onClick={deletePost}>
              {busy ? "Deleting…" : "Delete memory"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </article>
  );
}

function PostComments({ postId }: { postId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: comments = [], isPending, error, refetch } = useQuery(memoryCommentsQuery(postId));
  const { data: urls } = useMediaUrls(comments.map((comment) => comment.author_avatar));
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);

  async function refresh() {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["memory-comments", postId] }),
      qc.invalidateQueries({ queryKey: ["community-feed"] }),
    ]);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!user || !body.trim() || busy) return;
    setBusy(true);
    try {
      const { error } = await supabase
        .from("memory_comments")
        .insert({ memory_id: postId, author_id: user.id, body: body.trim() });
      if (error) throw error;
      setBody("");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not post your comment.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!user || removing) return;
    setRemoving(id);
    try {
      const { error } = await supabase
        .from("memory_comments")
        .delete()
        .eq("id", id)
        .eq("author_id", user.id);
      if (error) throw error;
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete comment.");
    } finally {
      setRemoving(null);
    }
  }

  return (
    <section className="border-t border-border px-4 py-4 sm:px-5" aria-label="Comments">
      {isPending && (
        <p role="status" className="py-3 text-sm text-muted-foreground">
          Loading comments…
        </p>
      )}
      {error && (
        <div className="flex items-center justify-between gap-2 text-sm">
          <span>Comments could not load.</span>
          <Button variant="ghost" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      )}
      {!isPending && !error && comments.length === 0 && (
        <p className="mb-4 text-sm text-muted-foreground">Be the first to leave a thought.</p>
      )}
      <ul className="space-y-4">
        {comments.map((comment) => (
          <li key={comment.id} className="flex items-start gap-2.5">
            <MemberAvatar
              name={comment.author_name}
              url={urls?.[comment.author_avatar]}
              className="size-8"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold">{comment.author_name}</span>
                <time className="text-[11px] text-muted-foreground" dateTime={comment.created_at}>
                  {formatDistanceToNowStrict(new Date(comment.created_at), { addSuffix: true })}
                </time>
              </div>
              <p className="mt-1 break-words text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                {comment.body}
              </p>
            </div>
            {comment.author_id === user?.id && (
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-muted-foreground hover:text-destructive"
                disabled={removing !== null}
                aria-label="Delete comment"
                title="Delete comment"
                onClick={() => remove(comment.id)}
              >
                <Trash2 />
              </Button>
            )}
          </li>
        ))}
      </ul>
      {user && (
        <form className="mt-4 flex items-end gap-2" onSubmit={submit}>
          <Textarea
            aria-label="Write a comment"
            placeholder="Leave a thoughtful comment…"
            rows={2}
            maxLength={1000}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            className="min-h-16 resize-none bg-background"
          />
          <Button
            type="submit"
            size="icon"
            className="size-10 shrink-0"
            aria-label="Post comment"
            title="Post comment"
            disabled={busy || !body.trim()}
          >
            {busy ? <Loader2 className="animate-spin" /> : <Send />}
          </Button>
        </form>
      )}
    </section>
  );
}
