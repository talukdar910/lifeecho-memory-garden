import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMediaUrls } from "@/lib/archive";
import { validateAddMembers } from "@/lib/message-rules";
import { addConversationMembers, messageableMembersQuery, type MessageableMember } from "@/lib/messages";
import { MemberAvatar } from "./member-avatar";

type Props = {
  conversationId: string;
  groupName: string;
  /** Everyone already in the group, the signed-in member included. */
  memberIds: readonly string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function AddMembersDialog({ conversationId, groupName, memberIds, open, onOpenChange }: Props) {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState<MessageableMember[]>([]);
  const [busy, setBusy] = useState(false);
  const { data = [], isLoading, isError } = useQuery({ ...messageableMembersQuery(search.trim()), enabled: open });
  const members = data.filter((m) => !memberIds.includes(m.id));
  const { data: urls } = useMediaUrls(members.map((m) => m.avatar_path));

  function toggle(member: MessageableMember) {
    setChosen((current) => (current.some((m) => m.id === member.id) ? current.filter((m) => m.id !== member.id) : [...current, member]));
  }

  async function add() {
    const problem = validateAddMembers(memberIds.length, chosen.length);
    if (problem) return void toast.error(problem);
    setBusy(true);
    try {
      await addConversationMembers(conversationId, chosen.map((m) => m.id));
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["conversation-members", conversationId] }),
        qc.invalidateQueries({ queryKey: ["conversations"] }),
      ]);
      toast.success(`${chosen.map((m) => m.full_name).join(", ")} added to ${groupName}.`);
      setChosen([]);
      setSearch("");
      onOpenChange(false);
    } catch {
      toast.error("Nobody was added. One of these members may no longer be reachable.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">Add people</DialogTitle>
          <DialogDescription>They join {groupName} now and see its messages from this moment on.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="add-member-search">Find a member</Label>
            <Input id="add-member-search" value={search} onChange={(e) => setSearch(e.target.value)} autoComplete="off" />
          </div>
          {chosen.length > 0 && <p className="text-sm text-muted-foreground">Chosen: {chosen.map((m) => m.full_name).join(", ")}</p>}
          <ul className="grid max-h-64 gap-1 overflow-y-auto" aria-label="Members to add">
            {isLoading && <li className="py-4 text-center"><Loader2 className="mx-auto animate-spin text-muted-foreground" /></li>}
            {isError && <li className="py-4 text-sm text-destructive">The members didn't load. Close this and try again.</li>}
            {!isLoading && !isError && members.length === 0 && (
              <li className="py-4 text-sm text-muted-foreground">
                {search.trim() ? "No other member matches that name." : "Everyone you can message is already in this group."}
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
          <Button variant="hero" className="rounded-full" disabled={busy || chosen.length === 0} onClick={add}>
            {busy && <Loader2 className="animate-spin" />} Add to group
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
