import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Image, Video, Mic, Lock, Globe2, Infinity as InfinityIcon, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Particles } from "@/components/lifeecho/particles";
import { siteUrl } from "@/lib/site";
import heroTree from "@/assets/hero-tree.webp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Atternis Life — Your Life. Your Emotions. Your Legacy." },
      {
        name: "description",
        content:
          "Atternis Life is a global digital memory platform to securely preserve the stories, photos, videos and voices of loved ones who have passed.",
      },
      { property: "og:title", content: "Atternis Life — Your Life. Your Emotions. Your Legacy." },
      {
        property: "og:description",
        content: "Securely preserve stories, photos, videos and audio of loved ones in a private Memory Archive.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: siteUrl("/") },
    ],
    links: [{ rel: "canonical", href: siteUrl("/") }],
  }),
  component: Index,
});

const formats = [
  { icon: BookOpen, title: "Stories", text: "Write down the moments, sayings and lessons that made them who they were." },
  { icon: Image, title: "Photos", text: "Gather albums from every corner of the family into one lasting place." },
  { icon: Video, title: "Videos", text: "Keep birthdays, weddings and everyday laughter exactly as they happened." },
  { icon: Mic, title: "Audio", text: "Hold on to the sound of a voice — a song, a greeting, a bedtime story." },
];

const promises = [
  { icon: Lock, title: "Private by default", text: "Every memory starts as Only me. You decide if it becomes Legacy or Public." },
  { icon: Globe2, title: "Shared across borders", text: "Read memories in your own language with AI translation, wherever you are." },
  { icon: InfinityIcon, title: "Built to last", text: "Securely stored so the people you love are remembered by generations to come." },
];

function Index() {
  return (
    <div className="landing-reflective">
      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <img
          src={heroTree}
          alt="A glowing tree of life with points of light rising into the night sky"
          width={1024}
          height={1536}
          fetchPriority="high"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-bottom opacity-60 grayscale sepia-[0.35] md:object-[center_75%]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-background/60 via-background/50 to-background" />
        <div className="pointer-events-none opacity-40"><Particles /></div>
        <div className="mx-auto flex min-h-[86vh] max-w-6xl flex-col justify-start px-5 pt-20 pb-24 md:justify-center md:pt-10">
          <p className="eyebrow animate-fade-up">A global digital memory platform</p>
          <h1 className="mt-5 max-w-3xl animate-fade-up text-5xl leading-[1.02] font-semibold md:text-7xl">
            Your Life. Your Emotions.{" "}
            <em className="text-aurora not-italic md:italic">Your Legacy.</em>
          </h1>
          <p className="landing-engraving mt-6 max-w-xl animate-fade-up text-2xl leading-relaxed text-muted-foreground [animation-delay:120ms]">
            Keep your stories, photos, videos and voice safe — private to you, passed on to the people you choose,
            or shared with the world. Every life leaves an echo.
          </p>
          <div className="mt-9 flex animate-fade-up flex-wrap gap-3 [animation-delay:220ms]">
            <Button asChild variant="outline" size="xl" className="landing-engraving border-primary/40 bg-secondary text-xl text-foreground hover:bg-accent">
              <Link to="/auth" search={{ mode: "signup" }}>
                Begin your Atternis Life <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline" size="xl" className="landing-engraving text-xl text-muted-foreground">
              <Link to="/auth">Sign in</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Formats */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <div className="max-w-2xl">
          <p className="eyebrow">The Memory Archive</p>
          <h2 className="mt-4 text-4xl font-semibold md:text-5xl">One home for everything they left behind.</h2>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {formats.map(({ icon: Icon, title, text }) => (
            <div key={title} className="glass-panel group rounded-2xl p-6 transition-all hover:-translate-y-1 hover:border-primary/40">
              <div className="flex size-11 items-center justify-center rounded-xl bg-aurora text-primary-foreground">
                <Icon className="size-5" />
              </div>
              <h3 className="mt-6 text-2xl font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Promise — white band */}
      <section className="bg-paper text-paper-foreground">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 md:grid-cols-[1.1fr_1fr] md:items-center">
          <div>
            <p className="eyebrow">Our promise</p>
            <h2 className="mt-4 text-4xl font-semibold md:text-5xl">Guarded with the care their memory deserves.</h2>
            <p className="mt-5 max-w-md text-paper-muted">
              Your archive lives in secure, private storage. Media is only ever shown through short-lived, protected
              links — never left open on the internet.
            </p>
          </div>
          <ul className="space-y-6">
            {promises.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-paper-foreground text-primary">
                  <Icon className="size-5" />
                </div>
                <div>
                  <h3 className="text-2xl font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-paper-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Steps */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <p className="eyebrow">How it works</p>
        <div className="mt-10 grid gap-10 md:grid-cols-3">
          {[
            ["01", "Create your account", "Join Atternis Life in under a minute with email or Google."],
            ["02", "Capture your memories", "Stories, experiences, thoughts, photos, videos and audio — each with its emotion."],
            ["03", "Choose your legacy", "Keep it private, leave it to the people you trust, or share it openly."],
          ].map(([n, t, d]) => (
            <div key={n} className="border-t border-border pt-6">
              <span className="font-display text-5xl text-aurora">{n}</span>
              <h3 className="mt-4 text-2xl font-semibold">{t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
        <section aria-labelledby="founder-heading" className="mt-24 border-t border-border pt-12 text-center">
          <p className="eyebrow">Founder and Creator</p>
          <h2 id="founder-heading" className="mt-4 text-4xl font-semibold md:text-5xl">Talukdar Mustofa Aazeen</h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            The original Founder and Creator of Atternis Life, who envisioned a lasting home where every life leaves an echo.
          </p>
          <Link to="/about" className="mt-5 inline-block text-primary underline-offset-4 hover:underline">About Us</Link>
        </section>
        <div className="glass-panel relative mt-24 overflow-hidden rounded-3xl px-6 py-16 text-center md:px-16">
          <Particles />
          <h2 className="relative text-4xl font-semibold md:text-5xl">Their story isn't over while it's still told.</h2>
          <Button asChild variant="hero" size="xl" className="relative mt-8">
            <Link to="/auth" search={{ mode: "signup" }}>
              Start preserving today
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
