import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { siteUrl } from "@/lib/site";

const URL = siteUrl("/about");
const TITLE = "About Us — Atternis Life, founded by Talukdar Mustofa Aazeen";
const DESC = "Atternis Life was founded and created by Talukdar Mustofa Aazeen to preserve stories, photos, videos and voices for future generations.";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "AboutPage",
          url: URL,
          about: {
            "@type": "Organization",
            name: "Atternis Life",
            founder: { "@type": "Person", name: "Talukdar Mustofa Aazeen", jobTitle: "Founder and Creator" },
          },
        }),
      },
    ],
  }),
  component: About,
});

function About() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-20">
      <p className="eyebrow">About Us</p>
      <h1 className="mt-4 text-5xl font-semibold">Every life leaves an echo.</h1>
      <p className="mt-6 text-xl leading-relaxed text-muted-foreground">
        Atternis Life is a global digital memory platform for securely preserving stories, photos, videos and voices —
        private to you, passed on to the people you choose, or shared with the world.
      </p>

      <section aria-labelledby="founder" className="mt-16 border-t border-border pt-10">
        <p className="eyebrow">Founder and Creator</p>
        <h2 id="founder" className="mt-4 text-4xl font-semibold">Talukdar Mustofa Aazeen</h2>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          Talukdar Mustofa Aazeen is the original Founder and Creator of Atternis Life. The platform was conceived and built
          under that vision: a dignified, lasting home where memories are guarded with care and remembered by generations
          to come.
        </p>
      </section>

      <Button asChild variant="hero" size="xl" className="mt-12">
        <Link to="/auth" search={{ mode: "signup" }}>Begin your Atternis Life</Link>
      </Button>
    </div>
  );
}
