import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { type FeedPost } from "@/lib/community";
import { MAX_COMMENT_LENGTH, validateComment } from "@/lib/memory-rules";

export function PostInteractions({ post }: { post: FeedPost }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [validation, setValidation] = useState<string | null>(null);
  const commentKey = ["memory-comments", post.id];
  const comments = useQuery({
    queryKey: commentKey,
    enabled: open && !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("memory_comment_list", { _memory: post.id });
      if (error) throw error;
      return data ?? [];
    },
  });
  const like = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in to like a memory.");
      const result = post.liked_by_me
        ? await supabase.from("memory_likes").delete().eq("memory_id", post.id).eq("user_id", user.id)
        : await supabase.from("memory_likes").insert({ memory_id: post.id });
      if (result.error) throw result.error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["community-feed"] }),
    onError: () => toast.error("Could not update your like. Please try again."),
  });
  const addComment = useMutation({
    mutationFn: async (text: string) => {
      if (!user) throw new Error("Please sign in to comment.");
      const invalid = validateComment(text);
      if (invalid) throw new Error(invalid);
      const { error } = await supabase.from("memory_comments").insert({ memory_id: post.id, body: text.trim() });
      if (error) throw error;
    },
    onSuccess: async () => {
      setBody("");
      setValidation(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: commentKey }),
        queryClient.invalidateQueries({ queryKey: ["community-feed"] }),
      ]);
    },
    onError: () => toast.error("Could not post your comment. Your text is still here; please try again."),
  });

  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2 text-sm text-muted-foreground">
        <Button type="button" variant="ghost" className={post.liked_by_me ? "text-primary" : "text-muted-foreground"}
          aria-label={post.liked_by_me ? "Unlike this memory" : "Like this memory"} aria-pressed={post.liked_by_me}
          disabled={!user || like.isPending} onClick={() => like.mutate()}>
          {like.isPending ? <Loader2 className="size-4 animate-spin" /> : <Heart className="size-4" fill={post.liked_by_me ? "currentColor" : "none"} />}
          {post.like_count} {post.like_count === 1 ? "like" : "likes"}
        </Button>
        <Button type="button" variant="ghost" className="text-muted-foreground" aria-label="View comments" onClick={() => setOpen(true)}>
          <MessageCircle className="size-4" /> {post.comment_count} {post.comment_count === 1 ? "comment" : "comments"}
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Comments</DialogTitle>
            <DialogDescription>On “{post.title}” · Comments are visible to other members.</DialogDescription>
          </DialogHeader>
          {comments.isPending && user && <p role="status">Loading comments…</p>}
          {comments.isError && <div role="alert"><p>Could not load comments.</p><Button variant="outline" onClick={() => void comments.refetch()}>Retry comments</Button></div>}
          {comments.isSuccess && (comments.data.length ? <ul className="space-y-4">
            {comments.data.map((comment) => <li key={comment.id} className="min-w-0">
              <p className="font-semibold">{comment.author_name || "Atternis Life member"}</p>
              <p className="post-metadata text-muted-foreground">{new Date(comment.created_at).toLocaleString()}</p>
              <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed">{comment.body}</p>
            </li>)}
          </ul> : <p className="text-muted-foreground">No comments yet. Share the first thought.</p>)}
          {user ? <form className="space-y-3" onSubmit={(event) => {
            event.preventDefault();
            const invalid = validateComment(body);
            setValidation(invalid);
            if (!invalid && !addComment.isPending) addComment.mutate(body);
          }}>
            <Textarea aria-label="Your comment" rows={3} maxLength={MAX_COMMENT_LENGTH} value={body}
              aria-invalid={!!validation} aria-describedby={validation ? `comment-error-${post.id}` : undefined}
              disabled={addComment.isPending} onChange={(event) => { setBody(event.target.value); setValidation(null); }} />
            {validation && <p id={`comment-error-${post.id}`} role="alert" className="text-destructive">{validation}</p>}
            <Button type="submit" disabled={addComment.isPending}>
              {addComment.isPending && <Loader2 className="size-4 animate-spin" />} {addComment.isPending ? "Posting…" : "Post comment"}
            </Button>
          </form> : <p>Please sign in to view and add comments.</p>}
        </DialogContent>
      </Dialog>
    </>
  );
}
