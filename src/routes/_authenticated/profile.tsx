import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Camera, Heart, Loader2, Pencil, Sparkles, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/lifeecho/status-badge";
import { LegacyContacts } from "@/components/lifeecho/legacy-contacts";
import { supabase } from "@/integrations/supabase/client";
import { legacyContactsQuery, myMemoriesQuery, profileQuery, removeMedia, uploadFile, useMediaUrls } from "@/lib/archive";
import { COUNTRIES, LANGUAGES } from "@/lib/locales";
import { MAX_UPLOAD_BYTES, validateBirthDate } from "@/lib/memory-rules";

export const Route = createFileRoute("/_authenticated/profile")({
  validateSearch: (s: Record<string, unknown>): { setup?: boolean | undefined } => ({
    setup: s["setup"] === true || s["setup"] === "true" ? true : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Your profile — Atternis Life" },
      { name: "description", content: "Your Atternis Life profile: name, date of birth, country and portrait." },
      { property: "og:title", content: "Your profile — Atternis Life" },
      { property: "og:description", content: "Your Life. Your Emotions. Your Legacy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(profileQuery()),
      context.queryClient.ensureQueryData(legacyContactsQuery()),
      context.queryClient.ensureQueryData(myMemoriesQuery()),
    ]),
  component: ProfilePage,
});

function ProfilePage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { setup } = Route.useSearch();
  const { data: me } = useSuspenseQuery(profileQuery());
  const p = me.profile;
  const [fullName, setFullName] = useState(p?.full_name ?? p?.display_name ?? "");
  const [dob, setDob] = useState(p?.date_of_birth ?? "");
  const [country, setCountry] = useState(p?.country ?? "");
  const [bio, setBio] = useState(p?.bio ?? "");
  const [language, setLanguage] = useState(p?.preferred_language ?? "en");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(!!setup || !p?.avatar_url);
  const { data: memories } = useSuspenseQuery(myMemoriesQuery());
  const { data: contacts } = useSuspenseQuery(legacyContactsQuery());
  const milestones = memories
    .filter((m) => m.memory_date)
    .sort((a, b) => (a.memory_date! < b.memory_date! ? -1 : 1))
    .slice(-6);
  const { data: urls } = useMediaUrls([p?.avatar_url]);
  const preview = avatar ? URL.createObjectURL(avatar) : p?.avatar_url ? urls?.[p.avatar_url] : undefined;

  async function save(e: FormEvent) {
    e.preventDefault();
    const dobErr = validateBirthDate(dob);
    if (dobErr) return void toast.error(dobErr);
    if (!country) return void toast.error("Please choose your country.");
    if (!avatar && !p?.avatar_url) return void toast.error("Please add a profile picture.");
    if (avatar && (!avatar.type.startsWith("image/") || avatar.size > MAX_UPLOAD_BYTES))
      return void toast.error("Your picture must be an image of 50 MB or less.");
    setBusy(true);
    try {
      let avatar_url = p?.avatar_url ?? null;
      if (avatar) {
        avatar_url = await uploadFile(avatar, "avatar");
        if (p?.avatar_url) await removeMedia([p.avatar_url]);
      }
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          date_of_birth: dob,
          country,
          bio: bio.trim() || null,
          avatar_url,
          preferred_language: language,
        })
        .eq("id", me.userId);
      if (error) throw error;
      setAvatar(null);
      toast.success(setup ? "Welcome to Atternis Life." : "Profile saved.");
      await qc.invalidateQueries({ queryKey: ["profile"] });
      if (setup) navigate({ to: "/community" });
      else setEditing(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save your profile");
    } finally {
      setBusy(false);
    }
  }

  if (!editing) {
    return (
      <div className="mx-auto max-w-2xl pb-12">
        <div className="bg-gradient-to-b from-primary/80 to-primary/30 px-4 pb-28 pt-5 md:rounded-b-3xl">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center">
            <span />
            <h1 className="text-xl font-semibold text-primary-foreground">Profile</h1>
            <Button variant="ghost" className="min-h-11 justify-self-end rounded-full bg-primary-foreground/10 px-3 text-base text-primary-foreground" onClick={() => setEditing(true)}>
              <Pencil /> Edit Profile
            </Button>
          </div>
        </div>
        <div className="relative mx-4 -mt-12 flow-root rounded-3xl bg-card px-5 pb-8 shadow-[var(--shadow-floating-post)]">
          <div className="-mt-14 flex flex-col items-center text-center">
            <div className="size-28 overflow-hidden rounded-full border-4 border-card bg-aurora">
              {preview && <img src={preview} alt="Your profile picture" className="size-full object-cover" />}
            </div>
            <h2 className="mt-3 text-3xl font-bold text-primary">{p?.full_name || p?.display_name || "Your details"}</h2>
            <div className="mt-2"><StatusBadge status={p?.status} /></div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-gradient-to-br from-primary to-primary/70 p-4 text-primary-foreground">
              <div className="flex items-center justify-between text-sm opacity-90">Memories <Heart className="size-4" /></div>
              <p className="mt-2 text-3xl font-semibold">{memories.length.toLocaleString()}</p>
            </div>
            <div className="rounded-2xl border border-border bg-background p-4">
              <div className="flex items-center justify-between text-sm text-muted-foreground">Legacy contacts <Users className="size-4" /></div>
              <p className="mt-2 text-3xl font-semibold text-primary">{contacts.length}</p>
            </div>
          </div>
          <section className="mt-7">
            <h3 className="text-xl font-semibold">About {(p?.full_name || p?.display_name || "").split(" ")[0] || "you"}</h3>
            <p className="mt-2 whitespace-pre-line leading-[var(--body-leading)] text-muted-foreground">
              {p?.bio || "Add a few words about yourself with Edit Profile."}
            </p>
          </section>
          <section className="mt-7">
            <h3 className="text-xl font-semibold">Personal milestones</h3>
            {milestones.length ? (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {milestones.map((m) => (
                  <div key={m.id} className="flex min-h-32 flex-col justify-between rounded-2xl bg-gradient-to-br from-primary to-primary/70 p-4 text-primary-foreground">
                    <span className="flex size-10 items-center justify-center rounded-full bg-primary-foreground/15"><Sparkles className="size-5" /></span>
                    <div className="min-w-0">
                      <p className="line-clamp-2 font-semibold leading-tight">{m.title}</p>
                      <p className="text-sm opacity-80">{m.memory_date!.slice(0, 4)}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-muted-foreground">Memories you add with a date will appear here as milestones.</p>
            )}
          </section>
        </div>
        <div className="px-5"><LegacyContacts ownEmail={me.email} locked={p?.status === "deceased"} /></div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-12">
      {!setup && (
        <Button variant="ghost" size="sm" className="mb-4" onClick={() => {
          setFullName(p?.full_name ?? p?.display_name ?? "");
          setDob(p?.date_of_birth ?? "");
          setCountry(p?.country ?? "");
          setBio(p?.bio ?? "");
          setLanguage(p?.preferred_language ?? "en");
          setAvatar(null);
          setEditing(false);
        }}>
          <X /> Cancel editing
        </Button>
      )}
      {setup && (
        <div className="mb-8 rounded-2xl border border-primary/30 bg-primary/5 p-5 text-sm">
          <p className="font-semibold">One last step to finish registering</p>
          <p className="mt-1 text-muted-foreground">
            Add a profile picture and check your details. Every Atternis Life member needs a full name, date of birth,
            country and photo.
          </p>
        </div>
      )}
      <p className="eyebrow">Your profile</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-4xl font-semibold">{fullName || "Your details"}</h1>
        <StatusBadge status={p?.status} />
      </div>
      <form onSubmit={save} className="glass-panel mt-8 grid gap-5 rounded-3xl p-6 md:p-8">
        <label className="group flex cursor-pointer items-center gap-4">
          <span className="relative size-24 overflow-hidden rounded-full bg-aurora">
            {preview && <img src={preview} alt="Your profile picture" className="size-full object-cover" />}
            <span className="absolute inset-0 flex items-center justify-center bg-background/50 opacity-0 transition-opacity group-hover:opacity-100">
              <Camera className="size-6" />
            </span>
          </span>
          <span className="text-sm text-muted-foreground">
            {p?.avatar_url || avatar ? "Change profile picture" : "Add a profile picture (required)"}
          </span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Profile picture"
            onChange={(e) => setAvatar(e.target.files?.[0] ?? null)}
          />
        </label>
        <div className="grid gap-2">
          <Label htmlFor="p-name">Full name</Label>
          <Input id="p-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-11" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="p-email">Email</Label>
          <Input id="p-email" value={me.email} disabled className="h-11" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="p-dob">Date of birth</Label>
            <Input id="p-dob" type="date" required value={dob} onChange={(e) => setDob(e.target.value)} className="h-11" />
          </div>
          <div className="grid gap-2">
            <Label>Country</Label>
            <Select value={country} onValueChange={setCountry}>
              <SelectTrigger className="h-11" aria-label="Country">
                <SelectValue placeholder="Choose country" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {COUNTRIES.map((c) => (
                  <SelectItem key={c.code} value={c.code}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid gap-2">
          <Label>Reading language</Label>
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="h-11" aria-label="Reading language">
              <SelectValue placeholder="Choose language" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {LANGUAGES.map((l) => (
                <SelectItem key={l.code} value={l.code}>
                  {l.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Memories from other members can be translated into this language with AI.</p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="p-bio">A few words about you (optional)</Label>
          <Textarea id="p-bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} />
        </div>
        <Button type="submit" variant="hero" size="lg" className="h-11 rounded-full" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />} {setup ? "Finish registration" : "Save profile"}
        </Button>
      </form>
      {!setup && <LegacyContacts ownEmail={me.email} locked={p?.status === "deceased"} />}
    </div>
  );
}
