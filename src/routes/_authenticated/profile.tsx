import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Camera, ChevronRight, Eye, Loader2, Pencil, X } from "lucide-react";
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
import { COUNTRIES, LANGUAGES, countryName } from "@/lib/locales";
import cover from "@/assets/profile-cover.webp.asset.json";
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
    // The page itself starts in the browser; this lets the cover load meanwhile.
    links: [{ rel: "preload", as: "image", href: cover.url, fetchPriority: "high" }],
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
  const recent = memories.slice(0, 5);
  const firstName = (p?.full_name || p?.display_name || "").split(" ")[0] || "you";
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

  async function changePicture(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_UPLOAD_BYTES)
      return void toast.error("Your picture must be an image of 50 MB or less.");
    setBusy(true);
    try {
      const avatar_url = await uploadFile(file, "avatar");
      const { error } = await supabase.from("profiles").update({ avatar_url }).eq("id", me.userId);
      if (error) throw error;
      if (p?.avatar_url) await removeMedia([p.avatar_url]);
      toast.success("Profile picture updated.");
      await qc.invalidateQueries({ queryKey: ["profile"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update your picture");
    } finally {
      setBusy(false);
    }
  }

  if (!editing) {
    const details = [
      ["Country", p?.country ? countryName(p.country) : null],
      ["Born", p?.date_of_birth ? new Date(`${p.date_of_birth}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : null],
      ["Email", me.email],
    ].filter((d): d is [string, string] => !!d[1]);
    return (
      <div className="profile-noir min-h-[calc(100dvh-4rem)] bg-background text-foreground">
        <div className="mx-auto max-w-2xl pb-12">
          <header className="relative overflow-hidden px-5 pt-4 text-center">
            {/* The cover is part of the design and is the same for every member. */}
            <img src={cover.url} alt="" aria-hidden draggable={false} fetchPriority="high" className="pointer-events-none absolute inset-x-0 top-0 h-72 w-full select-none object-cover opacity-60 md:mask-[linear-gradient(90deg,transparent,black_18%,black_82%,transparent)]" />
            <div aria-hidden className="absolute inset-x-0 top-0 h-72 bg-linear-to-b from-transparent via-transparent to-background" />
            <div className="relative">
              <div className="flex justify-end">
                <Button variant="ghost" className="min-h-11 rounded-full border border-border px-4 text-base text-primary" onClick={() => setEditing(true)}>
                  <Pencil /> Edit Profile
                </Button>
              </div>
              <label className="relative mx-auto mt-1 block size-44 cursor-pointer rounded-full">
                <span className="profile-portrait block size-full overflow-hidden rounded-full border-2 border-background bg-card">
                  {preview && <img src={preview} alt="Your profile picture" className="size-full object-cover" />}
                </span>
                <span className="absolute bottom-1 right-1 flex size-11 items-center justify-center rounded-full border border-primary/70 bg-background text-primary">
                  {busy ? <Loader2 className="size-5 animate-spin" /> : <Camera className="size-5" />}
                </span>
                <input type="file" accept="image/*" className="sr-only" aria-label="Change profile picture" disabled={busy}
                  onChange={(e) => { void changePicture(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              <h1 className="mt-5 text-4xl font-semibold text-primary">{p?.full_name || p?.display_name || "Your details"}</h1>
              <div className="mt-2"><StatusBadge status={p?.status} /></div>
              <svg aria-hidden viewBox="0 0 400 40" preserveAspectRatio="none" className="mt-4 h-9 w-full text-primary">
                <defs>
                  <linearGradient id="profile-chevron" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="currentColor" stopOpacity="0" />
                    <stop offset="0.5" stopColor="currentColor" />
                    <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon points="0,2 200,30 400,2 200,38" fill="url(#profile-chevron)" />
              </svg>
            </div>
          </header>

          <nav aria-label="Profile sections" className="mt-3 flex flex-col items-center text-xl">
            <a href="#profile-memories" className="flex min-h-11 items-center px-4 text-foreground">Memories</a>
            <a href="#legacy-contacts" className="flex min-h-11 items-center px-4 text-muted-foreground hover:text-foreground">Legacy Contacts</a>
            <Link to="/echo/$memberId" params={{ memberId: me.userId }} className="flex min-h-11 items-center gap-2 px-4 text-muted-foreground hover:text-foreground">
              <Eye className="size-5" /> View Profile
            </Link>
          </nav>

          <div className="px-6">
            <section className="mt-6">
              <h2 className="text-2xl font-medium text-primary">About {firstName}</h2>
              <p className="mt-2 whitespace-pre-line text-lg leading-snug">
                {p?.bio || "Add a few words about yourself with Edit Profile."}
              </p>
              <dl className="mt-4 grid gap-1">
                {details.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="truncate">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section id="profile-memories" className="mt-9 scroll-mt-24">
              <h2 className="text-2xl font-medium text-primary">Memories</h2>
              {recent.length ? (
                <ul className="mt-2 divide-y divide-border">
                  {recent.map((m) => (
                    <li key={m.id}>
                      <Link to="/dashboard" className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-lg leading-tight">{m.title}</p>
                          <p className="truncate text-sm capitalize text-muted-foreground">
                            {[m.memory_date?.slice(0, 4), m.privacy === "private" ? "Only me" : m.privacy].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <ChevronRight className="size-5 text-muted-foreground" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-muted-foreground">Your memories will appear here once you add the first one.</p>
              )}
              <Button asChild variant="ghost" className="mt-4 h-12 w-full rounded-full border border-border text-lg text-primary">
                <Link to="/dashboard">{memories.length ? `Open all ${memories.length.toLocaleString()} memories` : "Add your first memory"}</Link>
              </Button>
            </section>

            <LegacyContacts ownEmail={me.email} locked={p?.status === "deceased"} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-noir min-h-[calc(100dvh-4rem)] bg-background text-foreground">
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
      <form onSubmit={save} className="mt-8 grid gap-5 rounded-3xl border border-border bg-card p-6 md:p-8">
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
              <SelectContent className="profile-noir max-h-72">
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
            <SelectContent className="profile-noir max-h-72">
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
    </div>
  );
}
