import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CirclePlus, Loader2, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { legacyContactsQuery, requireUserId } from "@/lib/archive";
import { normalizeContactEmail, validateLegacyContact } from "@/lib/memory-rules";

/** The people who may see this member's Legacy memories after a verified passing. */
export function LegacyContacts({ ownEmail, locked }: { ownEmail: string; locked?: boolean }) {
  const qc = useQueryClient();
  const { data: contacts } = useSuspenseQuery(legacyContactsQuery());
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);

  async function add(e: FormEvent) {
    e.preventDefault();
    const err = validateLegacyContact(email, ownEmail, contacts.map((c) => c.contact_email));
    if (err) return void toast.error(err);
    setBusy(true);
    try {
      const uid = await requireUserId();
      const { error } = await supabase.from("legacy_contacts").insert({
        owner_id: uid,
        contact_email: normalizeContactEmail(email),
        contact_name: name.trim() || null,
      });
      if (error) throw error;
      setName("");
      setEmail("");
      setAdding(false);
      toast.success("Legacy contact added.");
      await qc.invalidateQueries({ queryKey: ["legacy-contacts"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add this contact");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    const { error } = await supabase.from("legacy_contacts").delete().eq("id", id);
    if (error) return void toast.error(error.message);
    toast.success("Legacy contact removed.");
    await qc.invalidateQueries({ queryKey: ["legacy-contacts"] });
  }

  return (
    <section id="legacy-contacts" className="mt-9 scroll-mt-24">
      <h2 className="text-2xl font-medium text-primary">Legacy Contacts</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Only these people can open your Legacy memories, and only after your passing is formally verified.
      </p>

      {contacts.length > 0 ? (
        <ul className="mt-4 divide-y divide-border">
          {contacts.map((c) => {
            const label = c.contact_name || c.contact_email;
            return (
              <li key={c.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 py-3">
                <span aria-hidden className="flex size-12 items-center justify-center rounded-full border border-primary/70 bg-card text-lg font-semibold text-primary">
                  {label.trim().charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-lg leading-tight">{label}</p>
                  {c.contact_name && <p className="truncate text-sm text-muted-foreground">{c.contact_email}</p>}
                </div>
                {!locked && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11 text-muted-foreground hover:text-destructive"
                    onClick={() => remove(c.id)}
                    aria-label={`Remove ${label}`}
                  >
                    <Trash2 />
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 text-muted-foreground">No legacy contacts yet. Add the family members or friends you trust.</p>
      )}

      {!locked && !adding && (
        <Button variant="hero" className="mt-5 h-12 w-full rounded-full text-lg" onClick={() => setAdding(true)}>
          <CirclePlus /> Add Legacy Contact
        </Button>
      )}
      {!locked && adding && (
        <form onSubmit={add} className="mt-5 grid gap-3 rounded-2xl border border-border bg-card p-4">
          <div className="grid gap-2">
            <Label htmlFor="lc-name">Name (optional)</Label>
            <Input id="lc-name" value={name} onChange={(e) => setName(e.target.value)} className="h-11" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="lc-email">Their email</Label>
            <Input id="lc-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Button type="button" variant="ghost" className="h-11 rounded-full" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="hero" className="h-11 rounded-full" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <UserPlus />} Add
            </Button>
          </div>
        </form>
      )}
      <p className="mt-4 text-xs text-muted-foreground">
        They'll need an Atternis Life account with this email to see your Legacy memories in the Memory Archive.
      </p>
    </section>
  );
}
