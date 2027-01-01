import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, MessageSquarePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMediaUrls } from "@/lib/archive";
import { MAX_GROUP_NAME_LENGTH, isGroupChat, validateNewChat } from "@/lib/message-rules";
import { messageableMembersQuery, startConversation, type MessageableMember } from "@/lib/messages";
import { MemberAvatar } from "./member-avatar";

export function NewChatDialog() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState<MessageableMember[]>([]);
  const [groupName, setGroupName] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: members = [], isLoading, isError } = useQuery({ ...messageableMembersQuery(search.trim()), enabled: open });
  const { data: urls } = useMediaUrls(members.map((m) => m.avatar_path));
  const group = isGroupChat(chosen.length);

  function toggle(member: MessageableMember) {
    setChosen((current) => (current.some((m) => m.id === member.id) ? current.filter((m) => m.id !== member.id) : [...current, member]));
  }

  async function create() {
    const problem = validateNewChat(chosen.length, groupName);
    if (problem) return void toast.error(problem);
    setBusy(true);
    try {
      const id = await startConversation(chosen.map((m) => m.id), group ? groupName.trim() : null);
      await qc.invalidateQueries({ queryKey: ["conversations"] });
      setOpen(false);
      setChosen([]);
      setGroupName("");
      setSearch("");
      await navigate({ to: "/messages/$conversationId", params: { conversationId: id } });
    } catch {
      toast.error("The chat wasn't started. One of these members may no longer be reachable.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="chat-plaque">
          <MessageSquarePlus aria-hidden strokeWidth={1.4} className="size-[1.15rem] shrink-0" />
          New chat
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">New chat</DialogTitle>
          <DialogDescription>Choose one member for a private chat, or several to start a group.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="member-search">Find a member</Label>
            <Input id="member-search" value={search} onChange={(e) => setSearch(e.target.value)} autoComplete="off" />
          </div>
          {chosen.length > 0 && (
            <p className="text-sm text-muted-foreground">Chosen: {chosen.map((m) => m.full_name).join(", ")}</p>
          )}
          <ul className="grid max-h-64 gap-1 overflow-y-auto" aria-label="Members">
            {isLoading && <li className="py-4 text-center"><Loader2 className="mx-auto animate-spin text-muted-foreground" /></li>}
            {isError && <li className="py-4 text-sm text-destructive">The members didn't load. Close this and try again.</li>}
            {!isLoading && !isError && members.length === 0 && (
              <li className="py-4 text-sm text-muted-foreground">
                {search.trim() ? "No member matches that name." : "Members who share in Community appear here."}
              </li>
            )}
            {members.map((m) => {
              const picked = chosen.some((c) => c.id === m.id);
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    aria-pressed={picked}
                    onClick={() => toggle(m)}
                    className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-secondary ${picked ? "bg-secondary" : ""}`}
                  >
                    <MemberAvatar url={m.avatar_path ? urls?.[m.avatar_path] : undefined} name={m.full_name} size="size-10" />
                    <span className="truncate text-lg">{m.full_name}</span>
                    <Check className={`size-5 text-primary ${picked ? "" : "invisible"}`} />
                  </button>
                </li>
              );
            })}
          </ul>
          {group && (
            <div className="grid gap-2">
              <Label htmlFor="group-name">Group name</Label>
              <Input id="group-name" value={groupName} maxLength={MAX_GROUP_NAME_LENGTH} onChange={(e) => setGroupName(e.target.value)} />
            </div>
          )}
          <Button variant="hero" className="rounded-full" disabled={busy || chosen.length === 0} onClick={create}>
            {busy && <Loader2 className="animate-spin" />}
            {group ? "Create group" : "Start chat"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
